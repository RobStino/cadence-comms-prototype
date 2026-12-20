/**
 * Calendar-page UI state shared by Calendar / Board / List views.
 * Lives at module scope so view, cursor and selection survive navigation.
 * Filters themselves live on the comms store (one shared filter bar, CAL-20/21).
 */
import type {
	CalendarEntry,
	ConfirmationTierResult,
	Message,
	MessageStatus,
	PlaceholderItem,
	ScheduleWarning
} from '$lib/types';
import { comms, type CommsFilters } from '$lib/stores/comms.svelte';
import { audienceStore } from '$lib/stores/audiences.svelte';
import { ui } from '$lib/stores/ui.svelte';
import { checkSchedule, messageRisk, overlapCount, type RiskInfo } from '$lib/data/comms-logic';
import { addDays, dayOf, diffDays, formatDateTime, startOfWeek, timeOf, weekday } from '$lib/data/dates';
import { STATUS_META } from '$lib/data/meta';
import { employees } from '$lib/data/employees';
import { NOW, TODAY } from '$lib/data/clock';

export type ViewKind = 'calendar' | 'board' | 'list';
export type CalMode = 'month' | 'week' | 'day';

export type Selection =
	| { kind: 'message'; id: string; date?: string }
	| { kind: 'placeholder'; id: string }
	| { kind: 'moment'; id: string }
	| null;

export type DragPayload =
	| { kind: 'message'; id: string; fromDate: string }
	| { kind: 'placeholder'; id: string; fromDate: string };

export type DayAlertKind = 'fatigue' | 'topic' | 'holiday' | 'weekend' | 'quiet';

export interface DayAlert {
	kind: DayAlertKind;
	severity: 'info' | 'warning' | 'critical';
	text: string;
	detail?: string;
	messageIds: string[];
	peopleAffected?: number;
}

export type LoadLevel = 'light' | 'moderate' | 'heavy';

/** Kinds of schedule warning that deserve a pill on the calendar day. */
const DAY_SCHEDULE_KINDS = new Set<ScheduleWarning['kind']>(['holiday', 'weekend', 'quiet_period']);

function placeholderMatches(p: PlaceholderItem, f: CommsFilters): boolean {
	if (f.search && !`${p.title} ${p.notes} ${p.tags.join(' ')}`.toLowerCase().includes(f.search.toLowerCase())) return false;
	// Holds have no status yet — they only show when the status filter allows drafts.
	if (f.statuses.length && !f.statuses.includes('draft')) return false;
	if (f.audienceIds.length && !(p.audienceId && f.audienceIds.includes(p.audienceId))) return false;
	if (f.channels.length && !f.channels.some((c) => p.channels.includes(c))) return false;
	if (f.ownerIds.length && !f.ownerIds.includes(p.ownerId)) return false;
	if (f.tags.length && !f.tags.some((t) => p.tags.includes(t))) return false;
	if (f.senderTypes.length || f.senderLeaderIds.length) return false;
	return true;
}

function groupBy<T>(items: T[], key: (x: T) => string): Map<string, T[]> {
	const m = new Map<string, T[]>();
	for (const it of items) {
		const k = key(it);
		const arr = m.get(k);
		if (arr) arr.push(it);
		else m.set(k, [it]);
	}
	return m;
}

export function loadLevel(n: number): LoadLevel {
	return n >= 5 ? 'heavy' : n >= 3 ? 'moderate' : 'light';
}

class Planner {
	view = $state<ViewKind>('calendar');
	mode = $state<CalMode>('month');
	cursor = $state(TODAY);

	selection = $state<Selection>(null);
	placeholderDialog = $state<{ open: boolean; date: string; time: string }>({ open: false, date: TODAY, time: '10:00' });
	gate = $state<{ messageId: string; target: MessageStatus } | null>(null);
	dragging = $state<DragPayload | null>(null);

	// ── derived lookups ────────────────────────────────────────────────────
	tiers = $derived(new Map<string, ConfirmationTierResult>(comms.messages.map((m) => [m.id, comms.tierFor(m)])));

	risks = $derived(new Map<string, RiskInfo>(comms.messages.map((m) => [m.id, messageRisk(m)])));

	/** Holiday / weekend / quiet-period / working-hours checks for every upcoming message. */
	scheduleWarnings = $derived(
		new Map<string, ScheduleWarning[]>(
			comms.messages
				.filter((m) => m.scheduledAt && m.status !== 'sent' && m.status !== 'cancelled')
				.map((m) => [m.id, comms.scheduleWarningsFor(m).filter((w) => w.kind !== 'past')])
		)
	);

	visiblePlaceholders = $derived(
		comms.showPlaceholders ? comms.placeholders.filter((p) => placeholderMatches(p, comms.filters)) : []
	);

	entriesByDay = $derived(groupBy(comms.filteredEntries, (e) => e.date));
	placeholdersByDay = $derived(groupBy(this.visiblePlaceholders, (p) => dayOf(p.slotAt)));

	overlayAudience = $derived(audienceStore.get(comms.overlayAudienceId));
	overlaySet = $derived(comms.overlayAudienceId ? (audienceStore.recipientSets.get(comms.overlayAudienceId) ?? null) : null);

	/** People in the overlay audience that each message reaches. */
	overlayHits = $derived.by(() => {
		const set = this.overlaySet;
		const out = new Map<string, number>();
		if (!set) return out;
		for (const m of comms.messages) {
			const r = audienceStore.recipientSets.get(m.audienceId);
			out.set(m.id, r ? overlapCount(r, set) : 0);
		}
		return out;
	});

	/** Per-day alert pills (CAL-6 collisions/fatigue + CAL-8 holiday/weekend/quiet). */
	dayAlerts = $derived.by(() => {
		const out = new Map<string, DayAlert[]>();
		const push = (day: string, a: DayAlert) => {
			const arr = out.get(day);
			if (arr) arr.push(a);
			else out.set(day, [a]);
		};
		for (const c of comms.collisions) {
			if (c.kind === 'fatigue_week') continue;
			push(c.date, {
				kind: c.kind === 'fatigue_day' ? 'fatigue' : 'topic',
				severity: c.severity,
				text: c.text,
				messageIds: c.messageIds,
				peopleAffected: c.peopleAffected
			});
		}
		for (const [id, warnings] of this.scheduleWarnings) {
			const m = comms.get(id);
			if (!m?.scheduledAt || m.recurrence) continue;
			const day = dayOf(m.scheduledAt);
			for (const w of warnings) {
				if (!DAY_SCHEDULE_KINDS.has(w.kind)) continue;
				const kind: DayAlertKind = w.kind === 'quiet_period' ? 'quiet' : (w.kind as 'holiday' | 'weekend');
				const existing = out.get(day)?.find((a) => a.kind === kind);
				if (existing) {
					if (!existing.messageIds.includes(id)) existing.messageIds.push(id);
					continue;
				}
				push(day, { kind, severity: w.severity, text: w.text, detail: w.detail, messageIds: [id] });
			}
		}
		return out;
	});

	// ── queries ────────────────────────────────────────────────────────────
	tier(id: string) {
		return this.tiers.get(id) ?? comms.tierFor(comms.get(id)!);
	}

	risk(id: string): RiskInfo {
		return this.risks.get(id) ?? { atRisk: false, reason: '' };
	}

	/** null = no overlay active; true/false = message reaches the overlay audience. */
	highlight(messageId: string): boolean | null {
		if (!this.overlaySet) return null;
		return (this.overlayHits.get(messageId) ?? 0) > 0;
	}

	placeholderHighlight(p: PlaceholderItem): boolean | null {
		if (!this.overlaySet) return null;
		const r = p.audienceId ? audienceStore.recipientSets.get(p.audienceId) : null;
		return r ? overlapCount(r, this.overlaySet) > 0 : false;
	}

	/** Overlay load for the Monday-based week starting at `weekStart`. */
	weekLoad(weekStart: string): { count: number; level: LoadLevel; entries: CalendarEntry[] } {
		const end = addDays(weekStart, 6);
		const entries = comms.entries.filter(
			(e) =>
				e.date >= weekStart &&
				e.date <= end &&
				comms.get(e.messageId)?.status !== 'cancelled' &&
				(this.overlayHits.get(e.messageId) ?? 0) > 0
		);
		return { count: entries.length, level: loadLevel(entries.length), entries };
	}

	// ── navigation ─────────────────────────────────────────────────────────
	step(dir: 1 | -1) {
		if (this.mode === 'month') {
			const [y, m] = this.cursor.split('-').map(Number);
			const d = new Date(Date.UTC(y!, m! - 1 + dir, 1));
			this.cursor = d.toISOString().slice(0, 10);
		} else this.cursor = addDays(this.cursor, this.mode === 'week' ? 7 * dir : dir);
	}

	today() {
		this.cursor = TODAY;
	}

	openDay(day: string) {
		this.cursor = day;
		this.view = 'calendar';
		this.mode = 'day';
	}

	openPlaceholderDialog(date = this.cursor >= TODAY ? this.cursor : TODAY, time = '10:00') {
		this.placeholderDialog = { open: true, date, time };
	}

	// ── status changes (CAL-18 gated moves) ────────────────────────────────
	requestStatus(id: string, target: MessageStatus) {
		const m = comms.get(id);
		if (!m || m.status === target) return;
		if (STATUS_META[target].gated) {
			this.gate = { messageId: id, target };
			return;
		}
		const prev = m.status;
		comms.setStatus(id, target);
		ui.toast({
			title: `Moved to ${STATUS_META[target].label}`,
			description: m.title,
			action: { label: 'Undo', onClick: () => comms.setStatus(id, prev) }
		});
	}

	// ── drag to reschedule (CAL-4) ─────────────────────────────────────────
	canDrag(m: Message): boolean {
		return !!m.scheduledAt && m.status !== 'sent' && m.status !== 'cancelled';
	}

	drop(target: { date: string; time?: string }) {
		const d = this.dragging;
		this.dragging = null;
		if (!d) return;
		if (d.kind === 'message') this.moveMessage(d.id, d.fromDate, target.date, target.time);
		else this.movePlaceholder(d.id, target.date, target.time);
	}

	/** Shift a message (or a whole recurring series) so that `fromDate` lands on `toDate`. */
	moveMessage(id: string, fromDate: string, toDate: string, toTime?: string, opts: { silent?: boolean } = {}) {
		const m = comms.get(id);
		if (!m?.scheduledAt) return null;
		if (!this.canDrag(m)) {
			if (!opts.silent) ui.toast({ title: `Can’t move a ${STATUS_META[m.status].label.toLowerCase()} message`, tone: 'danger' });
			return null;
		}
		const time = toTime ?? timeOf(m.scheduledAt);
		const newDatetime = `${toDate}T${time}`;
		if (newDatetime < NOW) {
			if (!opts.silent) ui.toast({ title: 'Can’t schedule into the past', description: `${formatDateTime(newDatetime)} has already passed.`, tone: 'danger' });
			return null;
		}
		const delta = diffDays(fromDate, toDate);
		const anchor = `${addDays(dayOf(m.scheduledAt), delta)}T${time}`;
		if (anchor === m.scheduledAt) return null;

		const prev = { scheduledAt: m.scheduledAt, recurrence: m.recurrence ? { ...m.recurrence } : null };
		const before = new Set(comms.collisionsFor(id).map((c) => c.id));
		const patch: Partial<Message> = { scheduledAt: anchor };
		if (m.recurrence) patch.recurrence = { ...m.recurrence, weekday: weekday(dayOf(anchor)) };
		comms.update(id, patch);

		const sched = checkSchedule(newDatetime, audienceStore.recipients(m.audienceId), comms.moments, {
			recipientLocalTime: m.recipientLocalTime,
			tags: m.tags
		}).filter((w) => w.kind !== 'past');
		const coll = comms.collisionsFor(id).filter((c) => !before.has(c.id));
		const warnings = [...coll.map((c) => c.text), ...sched.map((w) => w.text)];

		if (!opts.silent) {
			const undo = () => comms.update(id, prev);
			this.reportMove(`${m.title}${m.recurrence ? ' (series)' : ''}`, newDatetime, warnings, undo);
		}
		return warnings;
	}

	movePlaceholder(id: string, toDate: string, toTime?: string) {
		const p = comms.placeholders.find((x) => x.id === id);
		if (!p) return;
		const time = toTime ?? timeOf(p.slotAt);
		const slotAt = `${toDate}T${time}`;
		if (slotAt === p.slotAt) return;
		if (slotAt < NOW) {
			ui.toast({ title: 'Can’t reserve a slot in the past', tone: 'danger' });
			return;
		}
		const prev = p.slotAt;
		comms.updatePlaceholder(id, { slotAt });
		const recipients = p.audienceId ? audienceStore.recipients(p.audienceId) : employees;
		const sched = checkSchedule(slotAt, recipients, comms.moments, { tags: p.tags }).filter((w) => w.kind !== 'past');
		const extra = p.neededBy > toDate ? ['Slot is now before the needed-by date'] : [];
		this.reportMove(`Hold: ${p.title}`, slotAt, [...extra, ...sched.map((w) => w.text)], () =>
			comms.updatePlaceholder(id, { slotAt: prev })
		);
	}

	private reportMove(title: string, datetime: string, warnings: string[], undo: () => void) {
		if (warnings.length) {
			ui.toast({
				title: `Moved to ${formatDateTime(datetime)} · ${warnings.length} warning${warnings.length > 1 ? 's' : ''}`,
				description: `${title}: ${warnings.join(' · ')}`,
				tone: 'warning',
				duration: 8000,
				action: { label: 'Undo', onClick: undo }
			});
		} else {
			ui.toast({
				title: 'Moved cleanly — no conflicts',
				description: `${title} → ${formatDateTime(datetime)}`,
				tone: 'success',
				action: { label: 'Undo', onClick: undo }
			});
		}
	}

	weekStartOf(day: string) {
		return startOfWeek(day);
	}
}

export const planner = new Planner();
