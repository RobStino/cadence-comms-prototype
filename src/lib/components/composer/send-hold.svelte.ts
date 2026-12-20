/** Hold-to-unsend (CNF-6): a 10-second grace period before a confirmed send is committed. */
import type { ApprovalStep, MessageStatus } from '$lib/types';
import { NOW } from '$lib/data/clock';
import { formatDateTime } from '$lib/data/dates';
import { comms } from '$lib/stores/comms.svelte';
import { ui } from '$lib/stores/ui.svelte';
import { composer } from './composer.svelte';

export const HOLD_SECONDS = 10;

interface Hold {
	messageId: string;
	title: string;
	target: 'scheduled' | 'sent';
	scheduledAt: string | null;
	recipients: number;
	approvals: ApprovalStep[];
	/** Status to fall back to if unsent. */
	fallback: MessageStatus;
	startedAt: number;
}

class SendHold {
	hold = $state<Hold | null>(null);
	remainingMs = $state(0);
	#timer: ReturnType<typeof setInterval> | null = null;

	remaining = $derived(Math.ceil(this.remainingMs / 1000));
	progress = $derived(this.hold ? 1 - this.remainingMs / (HOLD_SECONDS * 1000) : 0);

	start(h: Omit<Hold, 'startedAt'>) {
		if (this.hold) this.commit();
		this.hold = { ...h, startedAt: Date.now() };
		this.remainingMs = HOLD_SECONDS * 1000;
		this.#timer = setInterval(() => {
			if (!this.hold) return;
			this.remainingMs = Math.max(0, HOLD_SECONDS * 1000 - (Date.now() - this.hold.startedAt));
			if (this.remainingMs <= 0) this.commit();
		}, 100);
	}

	#stop() {
		if (this.#timer) clearInterval(this.#timer);
		this.#timer = null;
	}

	commit() {
		const h = this.hold;
		this.#stop();
		if (!h) return;
		this.hold = null;
		const patch = {
			status: h.target,
			approvals: h.approvals,
			scheduledAt: h.target === 'sent' ? NOW : h.scheduledAt
		} as const;
		comms.update(h.messageId, { ...patch, approvals: [...h.approvals] });
		this.#syncComposer(h.messageId, h.target, patch.scheduledAt);
		ui.toast({
			tone: 'success',
			title: h.target === 'sent' ? `Sent “${h.title}”` : `Scheduled “${h.title}”`,
			description:
				h.target === 'sent'
					? `Delivering to ${h.recipients} people now · tracking confirmations`
					: `Goes out ${formatDateTime(h.scheduledAt!)} · now on the Calendar`
		});
	}

	unsend() {
		const h = this.hold;
		this.#stop();
		if (!h) return;
		this.hold = null;
		comms.update(h.messageId, { status: h.fallback, approvals: [...h.approvals] });
		this.#syncComposer(h.messageId, h.fallback);
		ui.toast({ tone: 'warning', title: 'Unsent', description: `“${h.title}” was cancelled before delivery and is back to ${h.fallback === 'approved' ? 'Approved' : 'Draft'}.` });
	}

	#syncComposer(id: string, status: MessageStatus, scheduledAt?: string | null) {
		const d = composer.draft;
		if (d?.id !== id) return;
		const wasClean = !composer.dirty;
		d.status = status;
		const m = comms.get(id);
		if (m) d.approvals = structuredClone($state.snapshot(m.approvals));
		if (scheduledAt !== undefined) d.scheduledAt = scheduledAt;
		if (wasClean) composer.markSaved();
	}
}

export const sendHold = new SendHold();
