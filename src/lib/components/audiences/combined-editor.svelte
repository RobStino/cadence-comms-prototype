<script lang="ts">
	import Plus from 'lucide-svelte/icons/plus';
	import Trash from 'lucide-svelte/icons/trash-2';
	import SquaresUnite from 'lucide-svelte/icons/squares-unite';
	import SquaresIntersect from 'lucide-svelte/icons/squares-intersect';
	import SquaresExclude from 'lucide-svelte/icons/squares-exclude';
	import type { Audience, AudienceCombineStep, CombineOperation } from '$lib/types';
	import { group, newId, rule } from '$lib/data/audience-engine';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import RuleGroup from './rule-group.svelte';
	import { OP_META, selectClass } from './shared';
	import { cn } from '$lib/utils';

	let { audience }: { audience: Audience } = $props();

	const combo = $derived(audience.combination!);
	const others = $derived(audienceStore.audiences.filter((a) => a.id !== audience.id));
	const OP_ICONS = { union: SquaresUnite, intersect: SquaresIntersect, exclude: SquaresExclude };

	/** Running count after the base and after each step (matched, before global suppression). */
	const running = $derived.by(() => {
		const snap = $state.snapshot(audience) as Audience;
		const counts: number[] = [];
		for (let i = 0; i <= snap.combination!.steps.length; i++) {
			const partial: Audience = {
				...snap,
				combination: { ...snap.combination!, steps: snap.combination!.steps.slice(0, i) }
			};
			counts.push(audienceStore.evaluateDraft(partial).matchedIds.length);
		}
		return counts;
	});

	function addStep(op: CombineOperation) {
		const fallback = others.find((a) => a.id !== combo.baseAudienceId) ?? others[0];
		const step: AudienceCombineStep =
			op === 'exclude'
				? {
						id: newId('step'),
						op,
						source: { type: 'rules', label: 'People on leave of absence', rules: group('AND', [rule('suppression', 'is', 'leave_of_absence')]) }
					}
				: { id: newId('step'), op, source: { type: 'audience', audienceId: fallback?.id ?? '' } };
		combo.steps.push(step);
	}

	function setSourceType(step: AudienceCombineStep, type: 'audience' | 'rules') {
		if (step.source.type === type) return;
		step.source =
			type === 'audience'
				? { type: 'audience', audienceId: others[0]?.id ?? '' }
				: { type: 'rules', label: 'Inline conditions', rules: group('AND', [rule('country', 'is', 'United States')]) };
	}

	const delta = (i: number) => running[i + 1]! - running[i]!;
</script>

<ol class="relative space-y-0">
	<!-- Base -->
	<li class="relative pb-3 pl-9">
		<span class="absolute top-0 left-0 flex size-7 items-center justify-center rounded-full border bg-background text-[11px] font-semibold">1</span>
		<span class="absolute top-7 bottom-0 left-[13px] w-px bg-border"></span>
		<div class="rounded-lg border bg-background p-3">
			<div class="mb-1.5 flex items-center justify-between gap-2">
				<span class="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Start with</span>
				<span class="text-xs tabular-nums"><span class="font-semibold">{running[0]}</span> <span class="text-muted-foreground">people</span></span>
			</div>
			<select class="{selectClass} w-full" bind:value={combo.baseAudienceId} aria-label="Base audience">
				{#each others as a (a.id)}
					<option value={a.id}>{a.name}</option>
				{/each}
			</select>
		</div>
	</li>

	{#each combo.steps as step, i (step.id)}
		{const Icon = $derived(OP_ICONS[step.op])}
		<li class="relative pb-3 pl-9">
			<span class={cn('absolute top-0 left-0 flex size-7 items-center justify-center rounded-full border', OP_META[step.op].tone)}>
				<Icon class="size-3.5" />
			</span>
			<span class="absolute top-7 bottom-0 left-[13px] w-px bg-border"></span>
			<div class="rounded-lg border bg-background p-3">
				<div class="mb-2 flex flex-wrap items-center gap-2">
					<div class="inline-flex rounded-md border p-0.5" role="group" aria-label="Operation">
						{#each ['union', 'intersect', 'exclude'] as const as op (op)}
							<button
								type="button"
								class={cn(
									'h-6 rounded-[5px] px-2 text-[11px] font-medium transition-colors',
									step.op === op ? OP_META[op].tone + ' border' : 'text-muted-foreground hover:text-foreground'
								)}
								aria-pressed={step.op === op}
								onclick={() => (step.op = op)}>{OP_META[op].label}</button
							>
						{/each}
					</div>
					<div class="inline-flex rounded-md border p-0.5" role="group" aria-label="Source">
						{#each [['audience', 'Audience'], ['rules', 'Conditions']] as const as [t, label] (t)}
							<button
								type="button"
								class={cn(
									'h-6 rounded-[5px] px-2 text-[11px] font-medium',
									step.source.type === t ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'
								)}
								onclick={() => setSourceType(step, t)}>{label}</button
							>
						{/each}
					</div>
					<span class="ml-auto text-xs tabular-nums">
						<span class={cn('font-medium', delta(i) > 0 ? 'text-emerald-700' : delta(i) < 0 ? 'text-red-700' : 'text-muted-foreground')}>
							{delta(i) > 0 ? '+' : ''}{delta(i)}
						</span>
						<span class="text-muted-foreground">→</span>
						<span class="font-semibold">{running[i + 1]}</span>
					</span>
					<button
						type="button"
						class="rounded-md p-1 text-muted-foreground hover:bg-red-50 hover:text-red-600"
						aria-label="Remove step"
						onclick={() => combo.steps.splice(i, 1)}><Trash class="size-3.5" /></button
					>
				</div>
				<p class="mb-2 text-xs text-muted-foreground">{OP_META[step.op].verb}…</p>
				{#if step.source.type === 'audience'}
					<select
						class="{selectClass} w-full"
						aria-label="Audience"
						value={step.source.audienceId}
						onchange={(e) => {
							if (step.source.type === 'audience') step.source.audienceId = e.currentTarget.value;
						}}
					>
						{#each others as a (a.id)}
							<option value={a.id}>{a.name} · {audienceStore.size(a.id)}</option>
						{/each}
					</select>
				{:else}
					<Input
						class="mb-2"
						aria-label="Label for these conditions"
						value={step.source.label}
						oninput={(e) => {
							if (step.source.type === 'rules') step.source.label = (e.currentTarget as HTMLInputElement).value;
						}}
					/>
					<RuleGroup group={step.source.rules} depth={1} />
				{/if}
			</div>
		</li>
	{/each}

	<li class="relative pl-9">
		<span class="absolute top-0 left-0 flex size-7 items-center justify-center rounded-full border border-dashed bg-background text-muted-foreground">
			<Plus class="size-3.5" />
		</span>
		<div class="flex flex-wrap items-center gap-1.5 pt-0.5">
			<Button variant="outline" size="xs" onclick={() => addStep('union')}><SquaresUnite /> Add (union)</Button>
			<Button variant="outline" size="xs" onclick={() => addStep('intersect')}><SquaresIntersect /> Keep only in (intersect)</Button>
			<Button variant="outline" size="xs" onclick={() => addStep('exclude')}><SquaresExclude /> Remove (exclude)</Button>
		</div>
	</li>
</ol>
