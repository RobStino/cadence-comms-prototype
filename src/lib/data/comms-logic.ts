/**
 * Pure planning logic: recurring expansion, confirmation tiers, collision & fatigue
 * detection, holiday / weekend / working-hours checks and at-risk detection.
 */
import type {
	Audience,
	AudienceResult,
	CalendarEntry,
	CollisionWarning,
	CompanyMoment,
	ConfirmationTier,
	ConfirmationTierReason,
	ConfirmationTierResult,
	Employee,
	Message,
	MessageStatus,
	PlaceholderItem,
	ScheduleWarning
} from '$lib/types';
import { NOW } from './clock';
import {
	addDays,
	addMonths,
	dayOf,
	diffMinutes,
	formatDay,
	formatTime,
	isWeekend,
	localHourIn,
	relativeFrom,
	startOfWeek,
	timeOf
} from './dates';
import { getEmployee, LEADERS, SENDER_LEADERS } from './employees';
import { TIER_META } from './meta';
import { KNOWN_LINK_DOMAINS, PROTECTED_TAGS } from './messages';

// ── Recurrence expansion ────────────────────────────────────────────────────

/** Expand messages (incl. recurring series) into concrete calendar entries in [from, to]. */
export function expandOccurrences(messages: Message[], from: string, to: string): CalendarEntry[] {
	const out: CalendarEntry[] = [];
	for (const m of messages) {
		if (!m.scheduledAt) continue;
		const time = timeOf(m.scheduledAt);
		const first = dayOf(m.scheduledAt);
		if (!m.recurrence) {
			if (first >= from && first <= to) {
				out.push({ key: m.id, messageId: m.id, date: first, time, datetime: m.scheduledAt, occurrence: 0 });
			}
			continue;
		}
		const r = m.recurrence;
		const until = r.until && r.until < to ? r.until : to;
		let day = first;
		let i = 0;
		while (day <= until && i < 400) {
			if (day >= from && !r.skipDates.includes(day)) {
				out.push({ key: `${m.id}#${i}`, messageId: m.id, date: day, time, datetime: `${day}T${time}`, occurrence: i });
			}
			day = r.frequency === 'monthly' ? addMonths(day, 1).slice(0, 8) + first.slice(8) : addDays(day, r.frequency === 'weekly' ? 7 : 14);
			i++;
		}
	}
	return out.sort((a, b) => a.datetime.localeCompare(b.datetime));
}

/** Recurring occurrences in the past render as Sent. */
export function entryStatus(m: Message, e: CalendarEntry, now = NOW): MessageStatus {
	if (m.recurrence && m.status !== 'cancelled' && e.datetime < now) return 'sent';
	return m.status;
}

export function nextOccurrence(m: Message, now = NOW): string | null {
	if (!m.scheduledAt) return null;
	if (!m.recurrence) return m.scheduledAt;
	const entries = expandOccurrences([m], dayOf(now), addDays(dayOf(now), 120));
	return entries.find((e) => e.datetime >= now)?.datetime ?? null;
}

// ── Tags ────────────────────────────────────────────────────────────────────

export function isProtectedTag(tag: string): boolean {
	return PROTECTED_TAGS.some((t) => t.toLowerCase() === tag.trim().toLowerCase());
}

/** Tags too generic to signal a topic collision. */
const GENERIC_TAGS = new Set(['engineering', 'leadership', 'sales', 'events', 'operations']);

// ── Links ───────────────────────────────────────────────────────────────────

export function linkDomains(m: Message): string[] {
	const out = new Set<string>();
	for (const b of m.blocks) {
		if (b.type === 'button' || b.type === 'link') {
			try {
				out.add(new URL(b.url).hostname.replace(/^www\./, ''));
			} catch {
				/* invalid URLs are flagged by pre-send checks */
			}
		}
	}
	return [...out];
}

export function isKnownDomain(host: string): boolean {
	return KNOWN_LINK_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
}

// ── Confirmation tiers ──────────────────────────────────────────────────────

const FUNCTION_HEADS = new Set(SENDER_LEADERS.map((e) => e.id));

/** Whole-function audiences (a department, or "everyone under" a function head). */
function functionWideLabel(audience: Audience | undefined): string | null {
	if (!audience?.rules) return null;
	for (const c of audience.rules.children) {
		if (c.kind !== 'rule') continue;
		if (c.field === 'under_manager' && FUNCTION_HEADS.has(String(c.value))) {
			return `everyone under ${getEmployee(String(c.value))?.name}`;
		}
		if (c.field === 'department' && (c.operator === 'is' || c.operator === 'in')) {
			return Array.isArray(c.value) ? c.value.join(' + ') : String(c.value);
		}
	}
	return null;
}

export function computeConfirmationTier(
	m: Message,
	audience: Audience | undefined,
	result: AudienceResult | undefined
): ConfirmationTierResult {
	const reasons: ConfirmationTierReason[] = [];
	const size = result?.recipientIds.length ?? 0;

	// Tier 2 — approval
	if (size > 500) reasons.push({ tier: 2, text: `Audience of ${size} people is over the 500-person threshold` });
	const fn = functionWideLabel(audience);
	if (fn) reasons.push({ tier: 2, text: `Targets an entire function (${fn})` });

	// Tier 3 — verified approval
	const unknown = linkDomains(m).filter((d) => !isKnownDomain(d));
	if (unknown.length) {
		reasons.push({ tier: 3, text: `New external link domain${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}` });
	}
	if (audience?.sensitive) reasons.push({ tier: 3, text: `“${audience.name}” is a sensitive audience` });

	// Tier 4 — dual control
	const prot = m.tags.filter(isProtectedTag);
	if (prot.length) reasons.push({ tier: 4, text: `Protected tag${prot.length > 1 ? 's' : ''}: ${prot.join(', ')}` });

	// Tier 5 — sender confirmation
	if (m.sender.type === 'leader_via_app' && m.sender.leaderId) {
		const leader = getEmployee(m.sender.leaderId);
		reasons.push({ tier: 5, text: `Sent on behalf of ${leader?.name ?? 'a leader'} — they confirm from their own device` });
	}

	if (!reasons.length) reasons.push({ tier: 1, text: 'Routine message from the organization identity to a small audience' });

	const tier = Math.max(...reasons.map((r) => r.tier)) as ConfirmationTier;
	reasons.sort((a, b) => b.tier - a.tier);
	return { tier, label: TIER_META[tier].label, requirement: TIER_META[tier].requirement, reasons };
}

/** Who needs to act for a given tier (used by approval flows). */
export function requiredConfirmers(m: Message, tier: ConfirmationTier): { role: string; personId: string | null }[] {
	const out: { role: string; personId: string | null }[] = [];
	if (tier >= 2) out.push({ role: tier >= 3 ? 'Verified approver' : 'Approver', personId: m.sender.approvedById ?? LEADERS.cpo });
	if (tier >= 4) out.push({ role: 'Second confirmer', personId: LEADERS.generalCounsel });
	if (tier === 5) out.push({ role: 'Sender (leader)', personId: m.sender.leaderId });
	return out;
}

// ── Schedule checks (CAL-8) ─────────────────────────────────────────────────

const WORK_START = 8;
const WORK_END = 18;

export function checkSchedule(
	datetime: string,
	recipients: Employee[],
	moments: CompanyMoment[],
	opts: { recipientLocalTime?: boolean; now?: string; tags?: string[] } = {}
): ScheduleWarning[] {
	const now = opts.now ?? NOW;
	const day = dayOf(datetime);
	const out: ScheduleWarning[] = [];

	if (datetime < now) {
		out.push({ kind: 'past', severity: 'critical', text: 'Send time is in the past' });
	}

	if (isWeekend(day)) {
		out.push({
			kind: 'weekend',
			severity: 'warning',
			text: `${formatDay(day, { weekday: true })} is a weekend`,
			detail: 'Weekend sends get ~40% lower read rates and may reach people off-duty.'
		});
	}

	const total = recipients.length || 1;
	for (const mo of moments) {
		const end = mo.endDate ?? mo.date;
		if (day < mo.date || day > end) continue;
		if (mo.kind === 'holiday') {
			const affected = mo.countries.length
				? recipients.filter((e) => mo.countries.includes(e.country)).length
				: recipients.length;
			if (!affected) continue;
			out.push({
				kind: 'holiday',
				severity: affected / total > 0.3 ? 'critical' : 'warning',
				text: `${mo.title} — public holiday for ${affected} of ${recipients.length} recipients`,
				detail: mo.description
			});
		} else if (mo.kind === 'quiet_period') {
			const scoped = mo.appliesToTags ?? [];
			if (scoped.length && !scoped.some((t) => (opts.tags ?? []).some((x) => x.toLowerCase() === t.toLowerCase()))) continue;
			out.push({ kind: 'quiet_period', severity: 'warning', text: `During “${mo.title}”`, detail: mo.description });
		}
	}

	// Working hours by recipient timezone.
	const byTz = new Map<string, number>();
	for (const e of recipients) byTz.set(e.timezone, (byTz.get(e.timezone) ?? 0) + 1);
	let outside = 0;
	const examples: string[] = [];
	for (const [tz, count] of byTz) {
		let hour: number;
		let localDay: string;
		if (opts.recipientLocalTime) {
			const [h, mm] = timeOf(datetime).split(':').map(Number);
			hour = h! + mm! / 60;
			localDay = day;
		} else {
			({ hour, day: localDay } = localHourIn(datetime, tz));
		}
		const off = hour < WORK_START || hour >= WORK_END || isWeekend(localDay);
		if (off) {
			outside += count;
			const city = tz.split('/').pop()!.replace('_', ' ');
			const hh = Math.floor(hour);
			const mm = Math.round((hour - hh) * 60);
			examples.push(`${city} ${formatTime(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`)}`);
		}
	}
	if (outside > 0 && !isWeekend(day)) {
		out.push({
			kind: 'outside_hours',
			severity: outside / total > 0.25 ? 'warning' : 'info',
			text: `${outside} recipient${outside === 1 ? '' : 's'} (${Math.round((outside / total) * 100)}%) outside working hours`,
			detail: `Local time: ${examples.slice(0, 3).join(', ')}. Consider “deliver in recipient’s local time”.`
		});
	}
	return out;
}

// ── Collision & fatigue (CAL-6) ─────────────────────────────────────────────

export const FATIGUE_DAY_THRESHOLD = 3;
export const FATIGUE_WEEK_THRESHOLD = 6;

function dominantDepartment(ids: Iterable<string>): { dept: string; share: number } | null {
	const counts = new Map<string, number>();
	let n = 0;
	for (const id of ids) {
		const d = getEmployee(id)?.department;
		if (!d) continue;
		counts.set(d, (counts.get(d) ?? 0) + 1);
		n++;
	}
	if (!n) return null;
	const [dept, c] = [...counts].sort((a, b) => b[1] - a[1])[0]!;
	return { dept, share: c / n };
}

export function computeCollisions(
	entries: CalendarEntry[],
	messages: Map<string, Message>,
	recipientsByAudience: Map<string, Set<string>>
): CollisionWarning[] {
	const out: CollisionWarning[] = [];
	const live = entries.filter((e) => messages.get(e.messageId)?.status !== 'cancelled');
	const recipientsOf = (e: CalendarEntry) =>
		recipientsByAudience.get(messages.get(e.messageId)!.audienceId) ?? new Set<string>();

	const group = (keyFn: (e: CalendarEntry) => string) => {
		const m = new Map<string, CalendarEntry[]>();
		for (const e of live) {
			const k = keyFn(e);
			m.set(k, [...(m.get(k) ?? []), e]);
		}
		return m;
	};

	const fatigue = (
		bucket: Map<string, CalendarEntry[]>,
		threshold: number,
		kind: 'fatigue_day' | 'fatigue_week'
	) => {
		for (const [key, list] of bucket) {
			if (list.length < threshold) continue;
			const counts = new Map<string, number>();
			for (const e of list) for (const id of recipientsOf(e)) counts.set(id, (counts.get(id) ?? 0) + 1);
			const affected = [...counts].filter(([, c]) => c >= threshold).map(([id]) => id);
			if (!affected.length) continue;
			const max = Math.max(...[...counts.values()]);
			const affectedSet = new Set(affected);
			const ids = list
				.filter((e) => [...recipientsOf(e)].some((id) => affectedSet.has(id)))
				.map((e) => e.messageId);
			const dom = dominantDepartment(affected);
			const who = dom && dom.share > 0.6 ? ` in ${dom.dept}` : '';
			const when = kind === 'fatigue_day' ? `on ${formatDay(key, { weekday: true })}` : `in the week of ${formatDay(key)}`;
			out.push({
				id: `${kind}:${key}`,
				kind,
				severity: kind === 'fatigue_day' ? 'warning' : 'info',
				date: key,
				messageIds: [...new Set(ids)],
				peopleAffected: affected.length,
				text: `${affected.length} people${who} get ${max} messages ${when}`
			});
		}
	};

	fatigue(group((e) => e.date), FATIGUE_DAY_THRESHOLD, 'fatigue_day');
	fatigue(group((e) => startOfWeek(e.date)), FATIGUE_WEEK_THRESHOLD, 'fatigue_week');

	// Topic collisions: same day, overlapping recipients, shared specific tag.
	for (const [day, list] of group((e) => e.date)) {
		for (let i = 0; i < list.length; i++) {
			for (let j = i + 1; j < list.length; j++) {
				const a = messages.get(list[i]!.messageId)!;
				const b = messages.get(list[j]!.messageId)!;
				if (a.id === b.id) continue;
				const shared = a.tags.filter((t) => b.tags.includes(t) && !GENERIC_TAGS.has(t));
				if (!shared.length) continue;
				const ra = recipientsOf(list[i]!);
				let overlap = 0;
				for (const id of recipientsOf(list[j]!)) if (ra.has(id)) overlap++;
				if (!overlap) continue;
				out.push({
					id: `topic:${day}:${a.id}:${b.id}`,
					kind: 'topic_collision',
					severity: 'warning',
					date: day,
					messageIds: [a.id, b.id],
					peopleAffected: overlap,
					text: `“${a.title}” and “${b.title}” both cover ${shared.map((t) => `#${t}`).join(', ')} on ${formatDay(day, { weekday: true })}`
				});
			}
		}
	}

	return out.sort((x, y) => x.date.localeCompare(y.date));
}

/** Messages a given set of people will receive (CAL-5 audience overlay). */
export function overlapCount(a: Set<string>, b: Set<string>): number {
	const [small, big] = a.size < b.size ? [a, b] : [b, a];
	let n = 0;
	for (const id of small) if (big.has(id)) n++;
	return n;
}

// ── At-risk detection (CAL-3) ───────────────────────────────────────────────

export interface RiskInfo {
	atRisk: boolean;
	reason: string;
}

export function messageRisk(m: Message, now = NOW): RiskInfo {
	const next = nextOccurrence(m, now);
	if (!next || m.status === 'sent' || m.status === 'cancelled') return { atRisk: false, reason: '' };
	const mins = diffMinutes(now, next);
	if (mins < 0) return { atRisk: false, reason: '' };
	if ((m.status === 'draft' || m.status === 'in_review') && mins <= 72 * 60) {
		const pending = m.approvals.filter((a) => a.status === 'pending').map((a) => getEmployee(a.approverId)?.name);
		const who = pending.length ? ` — waiting on ${pending.join(', ')}` : '';
		return {
			atRisk: true,
			reason: `${m.status === 'draft' ? 'Still a draft' : 'Not approved'}, sends ${relativeFrom(now, next)}${who}`
		};
	}
	if (m.status === 'approved' && mins <= 24 * 60) {
		return { atRisk: true, reason: `Approved but not scheduled — send window ${relativeFrom(now, next)}` };
	}
	return { atRisk: false, reason: '' };
}

export function placeholderRisk(p: PlaceholderItem, now = NOW): RiskInfo {
	const daysLeft = diffMinutes(now, `${p.neededBy}T23:59`) / 1440;
	if (daysLeft < 0) return { atRisk: true, reason: `Content was needed by ${formatDay(p.neededBy)}` };
	if (daysLeft <= 3) return { atRisk: true, reason: `Content needed by ${formatDay(p.neededBy, { weekday: true })}` };
	return { atRisk: false, reason: '' };
}

