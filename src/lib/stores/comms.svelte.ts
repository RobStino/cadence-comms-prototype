/** Reactive comms plan: messages, moments, placeholders, filters & derived warnings. */
import type {
	ChannelKey,
	CompanyMoment,
	Message,
	MessageStatus,
	PlaceholderItem
} from '$lib/types';
import { newId } from '$lib/data/audience-engine';
import { AUDIENCE_IDS } from '$lib/data/audiences';
import { CURRENT_USER_ID, NOW, ORG_SENDER_NAME } from '$lib/data/clock';
import {
	checkSchedule,
	computeCollisions,
	computeConfirmationTier,
	entryStatus,
	expandOccurrences,
	messageRisk,
	nextOccurrence,
	placeholderRisk
} from '$lib/data/comms-logic';
import { dayOf, timeOf } from '$lib/data/dates';
import { seedMessages, seedMoments, seedPlaceholders } from '$lib/data/messages';
import { audienceStore } from './audiences.svelte';

/** Window the calendar can navigate (recurring series expand inside it). */
export const RANGE_FROM = '2026-11-01';
export const RANGE_TO = '2027-03-31';

export interface CommsFilters {
	search: string;
	statuses: MessageStatus[];
	audienceIds: string[];
	channels: ChannelKey[];
	senderTypes: ('organization' | 'leader_via_app')[];
	senderLeaderIds: string[];
	ownerIds: string[];
	tags: string[];
}

const emptyFilters = (): CommsFilters => ({
	search: '',
	statuses: [],
	audienceIds: [],
	channels: [],
	senderTypes: [],
	senderLeaderIds: [],
	ownerIds: [],
	tags: []
});

function matches(m: Message, f: CommsFilters): boolean {
	if (f.search) {
		const q = f.search.toLowerCase();
		if (!`${m.title} ${m.subject} ${m.tags.join(' ')}`.toLowerCase().includes(q)) return false;
	}
	if (f.statuses.length && !f.statuses.includes(m.status)) return false;
	if (f.audienceIds.length && !f.audienceIds.includes(m.audienceId)) return false;
	if (f.channels.length && !f.channels.some((c) => m.channelPlan[c])) return false;
	if (f.senderTypes.length && !f.senderTypes.includes(m.sender.type)) return false;
	if (f.senderLeaderIds.length && !(m.sender.leaderId && f.senderLeaderIds.includes(m.sender.leaderId))) return false;
	if (f.ownerIds.length && !f.ownerIds.includes(m.ownerId)) return false;
	if (f.tags.length && !f.tags.some((t) => m.tags.includes(t))) return false;
	return true;
}

class CommsStore {
	messages = $state<Message[]>(structuredClone(seedMessages));
	moments = $state<CompanyMoment[]>(structuredClone(seedMoments));
	placeholders = $state<PlaceholderItem[]>(structuredClone(seedPlaceholders));

	filters = $state<CommsFilters>(emptyFilters());
	showMoments = $state(true);
	showPlaceholders = $state(true);
	/** CAL-5: highlight everything a given audience will receive. */
	overlayAudienceId = $state<string | null>(null);

	// ── derived ────────────────────────────────────────────────────────────
	messageById = $derived(new Map(this.messages.map((m) => [m.id, m])));

	entries = $derived(expandOccurrences(this.messages, RANGE_FROM, RANGE_TO));

	filteredMessages = $derived(this.messages.filter((m) => matches(m, this.filters)));

	filteredEntries = $derived.by(() => {
		const ok = new Set(this.filteredMessages.map((m) => m.id));
		return this.entries.filter((e) => ok.has(e.messageId));
	});

	activeFilterCount = $derived(
		(this.filters.search ? 1 : 0) +
			this.filters.statuses.length +
			this.filters.audienceIds.length +
			this.filters.channels.length +
			this.filters.senderTypes.length +
			this.filters.senderLeaderIds.length +
			this.filters.ownerIds.length +
			this.filters.tags.length
	);

	collisions = $derived(computeCollisions(this.entries, this.messageById, audienceStore.recipientSets));

	statusCounts = $derived.by(() => {
		const c: Record<MessageStatus, number> = { draft: 0, in_review: 0, approved: 0, scheduled: 0, sent: 0, cancelled: 0 };
		for (const m of this.messages) c[m.status]++;
		return c;
	});

	atRisk = $derived(
		this.messages.map((m) => ({ message: m, risk: messageRisk(m) })).filter((x) => x.risk.atRisk)
	);

	atRiskPlaceholders = $derived(
		this.placeholders.map((p) => ({ placeholder: p, risk: placeholderRisk(p) })).filter((x) => x.risk.atRisk)
	);

	allTags = $derived([...new Set(this.messages.flatMap((m) => m.tags))].sort());

	// ── queries ────────────────────────────────────────────────────────────
	get(id: string | null | undefined): Message | undefined {
		return id ? this.messageById.get(id) : undefined;
	}

	tierFor(m: Message) {
		return computeConfirmationTier(m, audienceStore.get(m.audienceId), audienceStore.result(m.audienceId));
	}

	riskFor(m: Message) {
		return messageRisk(m);
	}

	scheduleWarningsFor(m: Message, datetime: string | null = m.recurrence ? nextOccurrence(m) : m.scheduledAt) {
		if (!datetime) return [];
		return checkSchedule(datetime, audienceStore.recipients(m.audienceId), this.moments, {
			recipientLocalTime: m.recipientLocalTime,
			tags: m.tags
		});
	}

	collisionsFor(messageId: string) {
		return this.collisions.filter((c) => c.messageIds.includes(messageId));
	}

	collisionsOn(day: string) {
		return this.collisions.filter((c) => c.kind !== 'fatigue_week' && c.date === day);
	}

	momentsOn(day: string) {
		return this.moments.filter((m) => day >= m.date && day <= (m.endDate ?? m.date));
	}

	placeholdersOn(day: string) {
		return this.placeholders.filter((p) => dayOf(p.slotAt) === day);
	}

	entryStatus = entryStatus;

	resetFilters() {
		this.filters = emptyFilters();
	}

	// ── mutations ──────────────────────────────────────────────────────────
	update(id: string, patch: Partial<Message>) {
		const m = this.messageById.get(id);
		if (m) Object.assign(m, patch, { updatedAt: NOW });
	}

	setStatus(id: string, status: MessageStatus) {
		this.update(id, { status });
	}

	/** Move to a new day (keeps time) or full datetime. Recurring series shift their anchor. */
	reschedule(id: string, target: string) {
		const m = this.messageById.get(id);
		if (!m) return;
		const datetime = target.length === 10 ? `${target}T${timeOf(m.scheduledAt ?? `${target}T09:00`)}` : target;
		this.update(id, { scheduledAt: datetime });
	}

	blankMessage(init: Partial<Message> = {}): Message {
		return {
			id: newId('msg'),
			title: 'Untitled message',
			subject: '',
			format: 'announcement',
			status: 'draft',
			blocks: [],
			audienceId: AUDIENCE_IDS.allEmployees,
			channelPlan: { slack: true, teams: true, email: true, emailFallback: true, strategy: 'all' },
			scheduledAt: null,
			recipientLocalTime: false,
			sender: {
				type: 'organization',
				organizationName: ORG_SENDER_NAME,
				leaderId: null,
				preparedById: CURRENT_USER_ID,
				approvedById: null,
				replyRouting: 'shared_mailbox',
				replyAddress: 'comms@northstarlabs.com'
			},
			tags: [],
			ownerId: CURRENT_USER_ID,
			recurrence: null,
			approvals: [],
			metrics: null,
			createdAt: NOW,
			updatedAt: NOW,
			...init
		};
	}

	create(init: Partial<Message> = {}): Message {
		const m = this.blankMessage(init);
		this.messages.push(m);
		return m;
	}

	/** Upsert a full message (e.g. from the composer's working copy). */
	save(m: Message) {
		const snap = { ...($state.snapshot(m) as Message), updatedAt: NOW };
		const i = this.messages.findIndex((x) => x.id === m.id);
		if (i >= 0) this.messages[i] = snap;
		else this.messages.push(snap);
	}

	duplicate(id: string): Message | undefined {
		const m = this.messageById.get(id);
		if (!m) return;
		const copy: Message = {
			...($state.snapshot(m) as Message),
			id: newId('msg'),
			title: `${m.title} (copy)`,
			status: 'draft',
			approvals: [],
			metrics: null,
			createdAt: NOW,
			updatedAt: NOW
		};
		this.messages.push(copy);
		return copy;
	}

	remove(id: string) {
		this.messages = this.messages.filter((m) => m.id !== id);
	}

	/** Messages using an audience that haven't gone out yet (AUD-16 governance). */
	upcomingUsingAudience(audienceId: string): Message[] {
		return this.messages.filter(
			(m) => m.audienceId === audienceId && !['sent', 'cancelled'].includes(m.status) && (m.scheduledAt ?? '') >= dayOf(NOW)
		);
	}

	// placeholders
	addPlaceholder(init: Partial<PlaceholderItem> = {}): PlaceholderItem {
		const p: PlaceholderItem = {
			id: newId('ph'),
			title: 'Placeholder — content TBD',
			slotAt: `${dayOf(NOW)}T10:00`,
			ownerId: CURRENT_USER_ID,
			neededBy: dayOf(NOW),
			audienceId: null,
			channels: ['slack', 'email'],
			notes: '',
			tags: [],
			...init
		};
		this.placeholders.push(p);
		return p;
	}

	updatePlaceholder(id: string, patch: Partial<PlaceholderItem>) {
		const p = this.placeholders.find((x) => x.id === id);
		if (p) Object.assign(p, patch);
	}

	removePlaceholder(id: string) {
		this.placeholders = this.placeholders.filter((p) => p.id !== id);
	}

	/** Turn a hold into a real draft message in the same slot. */
	convertPlaceholder(id: string): Message | undefined {
		const p = this.placeholders.find((x) => x.id === id);
		if (!p) return;
		const m = this.create({
			title: p.title.replace(/\s*—\s*content TBD/i, ''),
			scheduledAt: p.slotAt,
			audienceId: p.audienceId ?? AUDIENCE_IDS.allEmployees,
			ownerId: p.ownerId,
			tags: [...p.tags],
			channelPlan: {
				slack: p.channels.includes('slack'),
				teams: p.channels.includes('teams'),
				email: p.channels.includes('email'),
				emailFallback: true,
				strategy: 'all'
			},
			notes: p.notes
		});
		this.removePlaceholder(id);
		return m;
	}

	// moments
	toggleMoments() {
		this.showMoments = !this.showMoments;
	}
}

export const comms = new CommsStore();
