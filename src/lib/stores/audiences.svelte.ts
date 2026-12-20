/** Reactive audience library + live evaluation results (Svelte 5 runes). */
import type { Audience, AudienceResult, Employee } from '$lib/types';
import { evaluateAudience, newId, group } from '$lib/data/audience-engine';
import { seedAudiences } from '$lib/data/audiences';
import { CURRENT_USER_ID, TODAY } from '$lib/data/clock';
import { employeeById, employees } from '$lib/data/employees';

class AudienceStore {
	audiences = $state<Audience[]>(structuredClone(seedAudiences));

	byId = $derived(new Map(this.audiences.map((a) => [a.id, a])));

	/** Live evaluation of every audience — recomputes whenever any definition changes. */
	results = $derived.by(() => {
		const env = { employees, audiences: this.byId };
		return new Map<string, AudienceResult>(this.audiences.map((a) => [a.id, evaluateAudience(a, env)]));
	});

	recipientSets = $derived(
		new Map([...this.results].map(([id, r]) => [id, new Set(r.recipientIds)]))
	);

	approved = $derived(this.audiences.filter((a) => a.approved));

	get(id: string | null | undefined): Audience | undefined {
		return id ? this.byId.get(id) : undefined;
	}

	result(id: string | null | undefined): AudienceResult | undefined {
		return id ? this.results.get(id) : undefined;
	}

	size(id: string | null | undefined): number {
		return this.result(id)?.recipientIds.length ?? 0;
	}

	recipients(id: string | null | undefined): Employee[] {
		return (this.result(id)?.recipientIds ?? []).map((pid) => employeeById.get(pid)!).filter(Boolean);
	}

	/** One-off evaluation for an unsaved draft definition (rule builder live counts). */
	evaluateDraft(draft: Audience): AudienceResult {
		const audiences = new Map(this.byId);
		audiences.set(draft.id, draft);
		return evaluateAudience(draft, { employees, audiences });
	}

	blank(): Audience {
		return {
			id: newId('aud'),
			name: 'Untitled audience',
			description: '',
			kind: 'dynamic',
			rules: group('AND', []),
			staticMemberIds: [],
			combination: null,
			includeNonEmployees: false,
			includeMissingData: false,
			sensitive: false,
			ownerId: CURRENT_USER_ID,
			approved: false,
			createdAt: TODAY,
			updatedAt: TODAY
		};
	}

	create(init: Partial<Audience> = {}): Audience {
		const a = { ...this.blank(), ...init };
		this.audiences.push(a);
		return a;
	}

	save(a: Audience) {
		const snapshot = $state.snapshot(a) as Audience;
		snapshot.updatedAt = TODAY;
		const i = this.audiences.findIndex((x) => x.id === a.id);
		if (i >= 0) this.audiences[i] = snapshot;
		else this.audiences.push(snapshot);
	}

	update(id: string, patch: Partial<Audience>) {
		const a = this.byId.get(id);
		if (a) Object.assign(a, patch, { updatedAt: TODAY });
	}

	duplicate(id: string): Audience | undefined {
		const a = this.byId.get(id);
		if (!a) return;
		const copy = { ...($state.snapshot(a) as Audience), id: newId('aud'), name: `${a.name} (copy)`, approved: false, ownerId: CURRENT_USER_ID, createdAt: TODAY, updatedAt: TODAY };
		this.audiences.push(copy);
		return copy;
	}

	remove(id: string) {
		this.audiences = this.audiences.filter((a) => a.id !== id);
	}
}

export const audienceStore = new AudienceStore();
