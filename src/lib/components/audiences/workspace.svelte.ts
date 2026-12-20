/** Working copy of the audience being edited: live evaluation, dirty tracking, save / discard. */
import type { Audience, AudienceKind, AudienceResult } from '$lib/types';
import { group, rule } from '$lib/data/audience-engine';
import { AUDIENCE_IDS } from '$lib/data/audiences';
import { TODAY } from '$lib/data/clock';
import { nextOccurrence } from '$lib/data/comms-logic';
import { audienceStore } from '$lib/stores/audiences.svelte';
import { comms } from '$lib/stores/comms.svelte';
import { ui } from '$lib/stores/ui.svelte';

const clone = (a: Audience): Audience => structuredClone($state.snapshot(a) as Audience);

class AudienceWorkspace {
	selectedId = $state<string | null>(null);
	draft = $state<Audience | null>(null);
	#baseline = $state('');
	/** Mobile: show detail pane instead of library. */
	mobileDetail = $state(false);
	/** Action waiting on the "discard unsaved changes?" dialog. */
	pendingDiscard = $state<{ label: string; run: () => void } | null>(null);

	/** Instant re-evaluation of the working copy on every edit. */
	result: AudienceResult | null = $derived(this.draft ? audienceStore.evaluateDraft(this.draft) : null);

	dirty = $derived(this.draft ? JSON.stringify(this.draft) !== this.#baseline : false);

	savedSize = $derived(this.selectedId ? audienceStore.size(this.selectedId) : 0);

	/** AUD-16: upcoming messages that depend on this audience (directly or via a combined audience). */
	dependents = $derived.by(() => {
		const id = this.selectedId;
		if (!id) return [];
		const via = new Map<string, string | null>([[id, null]]);
		for (const a of audienceStore.audiences) {
			const c = a.combination;
			if (!c || a.id === id) continue;
			if (c.baseAudienceId === id || c.steps.some((s) => s.source.type === 'audience' && s.source.audienceId === id)) {
				via.set(a.id, a.name);
			}
		}
		return comms.messages
			.filter((m) => via.has(m.audienceId) && m.status !== 'sent' && m.status !== 'cancelled')
			.map((m) => ({ message: m, next: nextOccurrence(m), via: via.get(m.audienceId) ?? null }))
			.filter((x) => x.next && x.next.slice(0, 10) >= TODAY)
			.sort((a, b) => a.next!.localeCompare(b.next!));
	});

	select(id: string, opts: { force?: boolean } = {}) {
		if (!opts.force && this.dirty && id !== this.selectedId) {
			const target = audienceStore.get(id);
			this.pendingDiscard = { label: target ? `Open “${target.name}”` : 'Continue', run: () => this.select(id, { force: true }) };
			return false;
		}
		const a = audienceStore.get(id);
		if (!a) return false;
		this.selectedId = id;
		this.draft = clone(a);
		this.#baseline = JSON.stringify(this.draft);
		this.mobileDetail = true;
		return true;
	}

	ensureSelection(preferred?: string | null) {
		if (this.draft && audienceStore.get(this.selectedId)) return;
		const id = preferred && audienceStore.get(preferred) ? preferred : AUDIENCE_IDS.allEngineering;
		this.select(id, { force: true });
		this.mobileDetail = false;
	}

	discard() {
		if (this.selectedId) this.select(this.selectedId, { force: true });
	}

	save() {
		if (!this.draft) return;
		const before = this.savedSize;
		audienceStore.save(this.draft);
		this.#baseline = JSON.stringify(this.draft);
		const after = audienceStore.size(this.draft.id);
		const delta = after - before;
		ui.toast({
			tone: 'success',
			title: `Saved “${this.draft.name}”`,
			description: delta ? `${after} recipients (${delta > 0 ? '+' : ''}${delta} vs. before)` : `${after} recipients · no change in membership`
		});
	}

	confirmDiscard() {
		const p = this.pendingDiscard;
		this.pendingDiscard = null;
		p?.run();
	}

	createNew(kind: AudienceKind, opts: { force?: boolean } = {}) {
		if (!opts.force && this.dirty) {
			this.pendingDiscard = { label: 'Create new audience', run: () => this.createNew(kind, { force: true }) };
			return;
		}
		const names: Record<AudienceKind, string> = {
			dynamic: 'Untitled dynamic segment',
			static: 'Untitled static list',
			combined: 'Untitled combined audience'
		};
		const a = audienceStore.create({
			kind,
			name: names[kind],
			rules: kind === 'dynamic' ? group('AND', [rule('department', 'is', 'Engineering')]) : null,
			combination: kind === 'combined' ? { baseAudienceId: AUDIENCE_IDS.usManagers, steps: [] } : null
		});
		this.select(a.id, { force: true });
	}

	duplicate() {
		if (!this.selectedId) return;
		const copy = audienceStore.duplicate(this.selectedId);
		if (copy) this.select(copy.id, { force: true });
	}

	remove() {
		const id = this.selectedId;
		if (!id) return;
		const name = this.draft?.name;
		audienceStore.remove(id);
		this.draft = null;
		this.selectedId = null;
		this.ensureSelection();
		ui.toast({ title: `Deleted “${name}”` });
	}
}

export const workspace = new AudienceWorkspace();
