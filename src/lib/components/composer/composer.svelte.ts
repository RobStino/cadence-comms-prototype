/**
 * Composer working copy: the message being edited, live tier / schedule / collision
 * evaluation, pre-send checks (CMP-16), preview state and block operations.
 */
import type { BlockType, ChannelKey, Message, MessageBlock, ScheduleWarning } from '$lib/types';
import { newId } from '$lib/data/audience-engine';
import { CURRENT_USER_ID, NOW } from '$lib/data/clock';
import {
	checkSchedule,
	computeCollisions,
	computeConfirmationTier,
	expandOccurrences,
	isKnownDomain
} from '$lib/data/comms-logic';
import { addDays, dayOf, startOfWeek } from '$lib/data/dates';
import { getEmployee, managerIds } from '$lib/data/employees';
import { audienceStore } from '$lib/stores/audiences.svelte';
import { comms } from '$lib/stores/comms.svelte';
import { ui } from '$lib/stores/ui.svelte';
import { CHANNEL_LABELS } from '$lib/data/meta';
import { hostOf, makeBlock, PERSONAS, withIds } from './blocks';
import type { Preset } from './presets';

export type CheckStatus = 'pass' | 'info' | 'warn' | 'fail';

export interface PreSendCheck {
	id: string;
	group: 'Content' | 'Links' | 'Audience' | 'Timing' | 'Sender';
	status: CheckStatus;
	title: string;
	detail?: string;
	/** Jump target: block id (and optional field) to focus. */
	blockId?: string;
	field?: 'alt' | 'url';
	/** Jump to a settings section instead. */
	section?: 'audience' | 'channels' | 'schedule' | 'sender' | 'tags';
}

export type Pane = 'editor' | 'preview' | 'checks';
export type PreviewChannel = ChannelKey;

const clone = (m: Message): Message => structuredClone($state.snapshot(m) as Message);
const MERGE_OK = new Set(['first_name', 'team', 'location']);

function blockText(b: MessageBlock): string {
	switch (b.type) {
		case 'headline':
		case 'richtext':
			return b.text;
		case 'callout':
			return `${b.title ?? ''} ${b.text}`;
		case 'quote':
			return `${b.text} ${b.attribution}`;
		case 'button':
		case 'link':
			return b.label;
		case 'acknowledge':
			return `${b.prompt} ${b.label}`;
		case 'poll':
			return `${b.question} ${b.options.join(' ')}`;
		case 'rating':
			return b.question;
		case 'rsvp':
			return b.eventTitle;
		default:
			return '';
	}
}

class ComposerState {
	draft = $state<Message | null>(null);
	#baseline = $state('');
	/** Not yet saved to the shared store. */
	isNew = $state(false);
	/** URL key the current draft was loaded for (`id` or `new:<nonce>`). */
	loadedKey = $state<string | null>(null);

	pane = $state<Pane>('editor');
	previewChannel = $state<PreviewChannel>('slack');
	compare = $state(false);
	teamsMode = $state<'desktop' | 'mobile'>('desktop');
	personaId = $state(PERSONAS[0]!.id);
	variant = $state<'non_managers' | 'managers'>('non_managers');

	presetOpen = $state(false);
	sendOpen = $state(false);
	/** Pending "discard unsaved changes?" decision. */
	pendingSwitch = $state<{ label: string; run: () => void; keep: () => void } | null>(null);
	lastTest = $state<{ channel: ChannelKey; at: string; snapshot: string } | null>(null);
	highlightBlockId = $state<string | null>(null);

	// ── derived ────────────────────────────────────────────────────────────
	dirty = $derived(this.draft ? this.isNew || JSON.stringify(this.draft) !== this.#baseline : false);

	persona = $derived(PERSONAS.find((p) => p.id === this.personaId) ?? PERSONAS[0]!);

	audience = $derived(audienceStore.get(this.draft?.audienceId));
	result = $derived(audienceStore.result(this.draft?.audienceId));
	recipients = $derived(audienceStore.recipients(this.draft?.audienceId));

	tier = $derived(this.draft ? computeConfirmationTier(this.draft, this.audience, this.result) : null);

	leader = $derived(this.draft?.sender.type === 'leader_via_app' ? getEmployee(this.draft.sender.leaderId) : undefined);

	/** Effective send time for checks: scheduled time, or "now" for immediate sends. */
	effectiveAt = $derived(this.draft ? (this.draft.scheduledAt ?? NOW) : NOW);

	scheduleWarnings = $derived.by((): ScheduleWarning[] => {
		const d = this.draft;
		if (!d) return [];
		return checkSchedule(this.effectiveAt, this.recipients, comms.moments, {
			recipientLocalTime: d.recipientLocalTime,
			tags: d.tags
		});
	});

	/** Collisions & fatigue as if this draft were on the calendar at its send time. */
	collisions = $derived.by(() => {
		const d = this.draft;
		if (!d) return [];
		const probe: Message = {
			...d,
			id: d.id,
			status: d.status === 'cancelled' ? 'draft' : d.status,
			scheduledAt: this.effectiveAt,
			recurrence: d.recurrence ? $state.snapshot(d.recurrence) : null,
			audienceId: d.audienceId,
			tags: [...d.tags]
		};
		const day = dayOf(this.effectiveAt);
		const from = startOfWeek(day);
		const to = addDays(from, 6);
		const others = comms.messages.filter((m) => m.id !== d.id);
		const all = [...others, probe];
		const entries = expandOccurrences(all, from, to);
		const map = new Map(all.map((m) => [m.id, m]));
		return computeCollisions(entries, map, audienceStore.recipientSets).filter(
			(c) => c.messageIds.includes(d.id) && (c.kind === 'fatigue_week' || c.date === day)
		);
	});

	managerCount = $derived(this.recipients.filter((e) => managerIds.has(e.id)).length);

	hasVariants = $derived(!!this.draft?.blocks.some((b) => b.variant && b.variant !== 'all'));

	coverage = $derived.by(() => {
		const d = this.draft;
		const out = { total: 0, slack: 0, teams: 0, teamsMobileOnly: 0, email: 0, fallback: 0, unreached: 0, delivered: 0 };
		if (!d) return out;
		const p = d.channelPlan;
		const chat = p.slack || p.teams;
		for (const e of this.recipients) {
			out.total++;
			const s = p.slack && e.channels.slack.reachable;
			const t = p.teams && e.channels.teams.reachable;
			const em = p.email && e.channels.email.reachable;
			if (s) out.slack++;
			if (t) out.teams++;
			if (t && e.channels.teams.mobileOnly) out.teamsMobileOnly++;
			if (em) out.email++;
			if (!s && !t && !em) {
				if (chat && p.emailFallback && e.channels.email.reachable) out.fallback++;
				else out.unreached++;
			}
		}
		out.delivered = out.total - out.unreached;
		return out;
	});

	enabledChannels = $derived(
		this.draft ? (['slack', 'teams', 'email'] as ChannelKey[]).filter((c) => this.draft!.channelPlan[c]) : []
	);

	checks = $derived.by((): PreSendCheck[] => {
		const d = this.draft;
		if (!d) return [];
		const out: PreSendCheck[] = [];

		// Content
		if (!d.subject.trim()) out.push({ id: 'subject', group: 'Content', status: 'fail', title: 'Subject line is empty', detail: 'Used as the email subject and the chat notification preview.' });
		if (!d.blocks.length) out.push({ id: 'blocks', group: 'Content', status: 'fail', title: 'Message has no content blocks' });
		const unknownMerge = new Set<string>();
		for (const b of d.blocks) {
			for (const m of blockText(b).matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)) if (!MERGE_OK.has(m[1]!)) unknownMerge.add(m[1]!);
		}
		if (unknownMerge.size) {
			out.push({ id: 'merge', group: 'Content', status: 'fail', title: `Unknown merge field${unknownMerge.size > 1 ? 's' : ''}: ${[...unknownMerge].map((k) => `{{${k}}}`).join(', ')}`, detail: 'Supported: {{first_name}}, {{team}}, {{location}}.' });
		}
		const images = d.blocks.filter((b) => b.type === 'image');
		let altOk = true;
		for (const b of images) {
			if (b.type !== 'image') continue;
			if (!b.url.trim()) {
				altOk = false;
				out.push({ id: `img-url-${b.id}`, group: 'Content', status: 'fail', title: 'Image block has no image', blockId: b.id });
			} else if (!b.alt.trim()) {
				altOk = false;
				out.push({ id: `alt-${b.id}`, group: 'Content', status: 'fail', title: 'Image is missing alt text', detail: 'Screen readers and Teams/email fallbacks need a description.', blockId: b.id, field: 'alt' });
			}
		}
		if (images.length && altOk) out.push({ id: 'alt-ok', group: 'Content', status: 'pass', title: `All ${images.length} image${images.length > 1 ? 's have' : ' has'} alt text` });
		for (const b of d.blocks) {
			if (b.type === 'poll' && b.options.filter((o) => o.trim()).length < 2) {
				out.push({ id: `poll-${b.id}`, group: 'Content', status: 'fail', title: 'Poll needs at least two options', blockId: b.id });
			}
		}

		// Links
		const links = d.blocks.filter((b) => b.type === 'button' || b.type === 'link');
		let linksOk = true;
		for (const b of links) {
			if (b.type !== 'button' && b.type !== 'link') continue;
			const host = hostOf(b.url);
			if (!b.url.trim()) {
				linksOk = false;
				out.push({ id: `link-${b.id}`, group: 'Links', status: 'fail', title: `“${b.label || 'Untitled'}” has an empty URL`, blockId: b.id, field: 'url' });
			} else if (!host || !/^https?:$/.test(new URL(b.url).protocol)) {
				linksOk = false;
				out.push({ id: `link-${b.id}`, group: 'Links', status: 'fail', title: `Broken link: “${b.url}”`, detail: 'URLs must start with https://', blockId: b.id, field: 'url' });
			} else if (!isKnownDomain(host)) {
				linksOk = false;
				out.push({ id: `link-${b.id}`, group: 'Links', status: 'warn', title: `Unverified external domain: ${host}`, detail: 'First use of this domain — requires Tier 3 verified approval.', blockId: b.id, field: 'url' });
			}
		}
		if (links.length && linksOk) {
			const tracked = links.filter((b) => (b.type === 'button' || b.type === 'link') && b.tracked).length;
			out.push({ id: 'links-ok', group: 'Links', status: 'pass', title: `${links.length} link${links.length > 1 ? 's' : ''} resolve to verified domains`, detail: `${tracked} of ${links.length} tracked` });
		}

		// Audience
		const c = this.coverage;
		if (!this.audience) out.push({ id: 'aud', group: 'Audience', status: 'fail', title: 'No audience selected', section: 'audience' });
		else if (c.total === 0) out.push({ id: 'aud', group: 'Audience', status: 'fail', title: '0 recipients', detail: `“${this.audience.name}” currently matches nobody after suppressions.`, section: 'audience' });
		else if (c.total > 500) out.push({ id: 'aud', group: 'Audience', status: 'warn', title: `Large audience: ${c.total} people`, detail: 'Over 500 recipients — double-check this is meant to go company-wide.', section: 'audience' });
		else out.push({ id: 'aud', group: 'Audience', status: 'pass', title: `${c.total} recipients in “${this.audience.name}”`, section: 'audience' });
		const suppressed = this.result?.suppressed.length ?? 0;
		if (suppressed) out.push({ id: 'supp', group: 'Audience', status: 'info', title: `${suppressed} excluded by global suppressions`, detail: 'Leave of absence, notice period and legal hold are applied automatically.' });
		if (!this.enabledChannels.length) out.push({ id: 'ch', group: 'Audience', status: 'fail', title: 'No delivery channel selected', section: 'channels' });
		else if (c.unreached) out.push({ id: 'ch', group: 'Audience', status: 'warn', title: `${c.unreached} people can’t be reached on the selected channels`, detail: d.channelPlan.emailFallback ? 'They have no reachable channel at all.' : 'Turn on the email fallback to reach them.', section: 'channels' });
		else out.push({ id: 'ch', group: 'Audience', status: 'pass', title: `Everyone reachable${c.fallback ? ` (${c.fallback} via email fallback)` : ''}`, section: 'channels' });

		// Timing
		for (const w of this.scheduleWarnings) {
			out.push({ id: `sched-${w.kind}-${w.text}`, group: 'Timing', status: w.severity === 'critical' ? 'fail' : w.severity === 'warning' ? 'warn' : 'info', title: w.text, detail: w.detail, section: 'schedule' });
		}
		for (const col of this.collisions) {
			out.push({ id: `col-${col.id}`, group: 'Timing', status: col.severity === 'info' ? 'info' : 'warn', title: col.text, detail: col.kind === 'topic_collision' ? 'Topic collision' : col.kind === 'fatigue_day' ? 'Daily fatigue threshold' : 'Weekly fatigue threshold', section: 'schedule' });
		}
		if (!this.scheduleWarnings.length && !this.collisions.length) {
			out.push({ id: 'sched-ok', group: 'Timing', status: 'pass', title: 'No holiday, weekend, working-hours or collision issues', section: 'schedule' });
		}

		// Sender
		const s = d.sender;
		if (s.type === 'leader_via_app' && !s.leaderId) out.push({ id: 'sender', group: 'Sender', status: 'fail', title: 'Choose which leader this is sent on behalf of', section: 'sender' });
		if (s.type === 'organization' && (s.replyRouting === 'leader' || s.replyRouting === 'assistant')) {
			out.push({ id: 'reply', group: 'Sender', status: 'fail', title: 'Reply routing points to a leader, but the sender is the organization', section: 'sender' });
		} else if (s.replyRouting === 'no_reply' && !s.autoResponse?.trim()) {
			out.push({ id: 'reply', group: 'Sender', status: 'warn', title: 'No-reply has no auto-response note', detail: 'People who reply won’t know where to go.', section: 'sender' });
		} else {
			out.push({ id: 'reply', group: 'Sender', status: 'pass', title: `Replies route to ${this.replyTarget}`, section: 'sender' });
		}

		// Test send
		const snap = JSON.stringify(d.blocks);
		out.push(
			this.lastTest
				? { id: 'test', group: 'Content', status: this.lastTest.snapshot === snap ? 'pass' : 'info', title: this.lastTest.snapshot === snap ? `Test sent to yourself on ${CHANNEL_LABELS[this.lastTest.channel]}` : 'Content changed since your last test send' }
				: { id: 'test', group: 'Content', status: 'info', title: 'Send yourself a test before going out' }
		);
		return out;
	});

	failCount = $derived(this.checks.filter((c) => c.status === 'fail').length);
	warnCount = $derived(this.checks.filter((c) => c.status === 'warn').length);

	replyTarget = $derived.by(() => {
		const s = this.draft?.sender;
		if (!s) return '';
		const leader = getEmployee(s.leaderId);
		switch (s.replyRouting) {
			case 'shared_mailbox':
				return 'comms@northstarlabs.com';
			case 'assistant':
				return leader ? this.assistantFor(leader.id).email : 'the leader’s assistant';
			case 'leader':
				return leader?.email ?? 'the leader';
			case 'no_reply':
				return 'no-reply (auto-response)';
		}
	});

	assistantFor(leaderId: string) {
		const ea = getEmployee('emp_hannah_brooks');
		if (leaderId === 'emp_maya_lin' && ea) return { name: ea.name, email: ea.email };
		const l = getEmployee(leaderId);
		const first = l?.firstName.toLowerCase() ?? 'exec';
		return { name: `${l?.firstName ?? 'Leader'}’s EA`, email: `ea-${first}@northstarlabs.com` };
	}

	// ── loading ────────────────────────────────────────────────────────────
	#set(m: Message, key: string, isNew: boolean) {
		this.draft = m;
		this.#baseline = JSON.stringify(m);
		this.isNew = isNew;
		this.loadedKey = key;
		this.lastTest = null;
		this.highlightBlockId = null;
	}

	load(id: string): boolean {
		const m = comms.get(id);
		if (!m) return false;
		this.#set(clone(m), id, false);
		return true;
	}

	startNew(key: string, preset?: Preset) {
		const m = comms.blankMessage({ title: 'Untitled message' });
		this.#set(m, key, true);
		if (preset) this.applyPreset(preset);
		else this.presetOpen = true;
	}

	applyPreset(p: Preset) {
		const d = this.draft;
		if (!d) return;
		d.format = p.format;
		d.title = p.title;
		d.subject = p.subject;
		d.audienceId = p.audienceId;
		d.blocks = withIds(structuredClone(p.blocks));
		d.channelPlan = { ...d.channelPlan, ...p.channels };
		d.tags = [...p.tags];
		d.sender = {
			...d.sender,
			type: p.leaderId ? 'leader_via_app' : 'organization',
			leaderId: p.leaderId,
			replyRouting: p.replyRouting,
			autoResponse: p.replyRouting === 'no_reply' ? 'This mailbox isn’t monitored. For help, post in #it-help or email it@northstarlabs.com.' : d.sender.autoResponse
		};
		this.presetOpen = false;
	}

	/** Snapshot the working copy into the shared store. */
	save(opts: { quiet?: boolean } = {}) {
		const d = this.draft;
		if (!d) return;
		comms.save(d);
		this.#baseline = JSON.stringify(d);
		this.isNew = false;
		this.loadedKey = d.id;
		if (!opts.quiet) ui.toast({ tone: 'success', title: 'Draft saved', description: `“${d.title}” is up to date on the Calendar, Board and List.` });
	}

	markSaved() {
		if (this.draft) this.#baseline = JSON.stringify(this.draft);
	}

	/** Guard navigation away from unsaved edits. */
	guard(label: string, run: () => void, keep: () => void = () => {}) {
		if (!this.dirty) return run();
		this.pendingSwitch = { label, run, keep };
	}

	// ── blocks ─────────────────────────────────────────────────────────────
	addBlock(type: BlockType, at?: number) {
		const d = this.draft;
		if (!d) return;
		const b = makeBlock(type);
		d.blocks.splice(at ?? d.blocks.length, 0, b);
		this.flash(b.id);
	}

	moveBlock(from: number, to: number) {
		const d = this.draft;
		if (!d || to < 0 || to >= d.blocks.length || from === to) return;
		const [b] = d.blocks.splice(from, 1);
		d.blocks.splice(to, 0, b!);
	}

	duplicateBlock(i: number) {
		const d = this.draft;
		if (!d) return;
		const copy = { ...structuredClone($state.snapshot(d.blocks[i]!)), id: newId('blk') } as MessageBlock;
		d.blocks.splice(i + 1, 0, copy);
		this.flash(copy.id);
	}

	removeBlock(i: number) {
		const d = this.draft;
		if (!d) return;
		const [removed] = d.blocks.splice(i, 1);
		if (!removed) return;
		ui.toast({
			title: 'Block deleted',
			action: { label: 'Undo', onClick: () => this.draft?.blocks.splice(i, 0, removed) }
		});
	}

	/** CMP-8: split a block into an "everyone else" + tailored "managers" version. */
	addManagerVariant(i: number) {
		const d = this.draft;
		if (!d) return;
		const b = d.blocks[i]!;
		b.variant = 'non_managers';
		const copy = { ...structuredClone($state.snapshot(b)), id: newId('blk'), variant: 'managers' } as MessageBlock;
		if (copy.type === 'richtext') copy.text = `**For people managers:** ${copy.text}\n- Please cascade this to your team by Friday`;
		if (copy.type === 'headline') copy.text = `${copy.text} — what managers need to know`;
		if (copy.type === 'callout') copy.title = 'For managers';
		d.blocks.splice(i + 1, 0, copy);
		this.variant = 'managers';
		this.flash(copy.id);
	}

	flash(id: string) {
		this.highlightBlockId = id;
		setTimeout(() => {
			if (this.highlightBlockId === id) this.highlightBlockId = null;
		}, 1600);
	}

	/** Jump to a block (and field) from a check or preview. */
	jumpTo(blockId: string, field?: 'alt' | 'url') {
		this.pane = 'editor';
		this.flash(blockId);
		requestAnimationFrame(() => {
			const el = document.getElementById(`block-${blockId}`);
			el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
			const input = field ? (document.getElementById(`${field}-${blockId}`) as HTMLInputElement | null) : null;
			setTimeout(() => input?.focus({ preventScroll: true }), 250);
		});
	}

	jumpToSection(section: NonNullable<PreSendCheck['section']>) {
		this.pane = 'editor';
		requestAnimationFrame(() => document.getElementById(`section-${section}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
	}

	setPersona(id: string) {
		this.personaId = id;
		this.variant = this.persona.isManager ? 'managers' : 'non_managers';
	}

	// ── test send ──────────────────────────────────────────────────────────
	testSend(channel: ChannelKey) {
		const d = this.draft;
		if (!d) return;
		const me = getEmployee(CURRENT_USER_ID);
		const dest = channel === 'slack' ? 'Slack DM from Cadence' : channel === 'teams' ? 'Teams chat from Cadence' : me?.email ?? 'your inbox';
		const tracked = d.blocks.filter((b) => (b.type === 'button' || b.type === 'link') && b.tracked).length;
		this.lastTest = { channel, at: NOW, snapshot: JSON.stringify(d.blocks) };
		ui.toast({
			tone: 'success',
			title: `Test delivered to ${dest}`,
			description: `${d.blocks.length} blocks rendered as ${this.persona.name} · ${tracked} tracked link${tracked === 1 ? '' : 's'} · delivered in 1.4s`
		});
	}
}

export const composer = new ComposerState();
