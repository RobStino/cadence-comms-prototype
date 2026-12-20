<script lang="ts">
	import Plus from 'lucide-svelte/icons/plus';
	import GitBranchPlus from 'lucide-svelte/icons/git-branch-plus';
	import Trash from 'lucide-svelte/icons/trash-2';
	import type { AudienceRuleGroup } from '$lib/types';
	import { group as makeGroup, rule as makeRule } from '$lib/data/audience-engine';
	import { Button } from '$lib/components/ui/button';
	import RuleRow from './rule-row.svelte';
	import RuleGroup from './rule-group.svelte';
	import { cn } from '$lib/utils';

	let {
		group,
		depth = 0,
		onremove
	}: { group: AudienceRuleGroup; depth?: number; onremove?: () => void } = $props();

	const joiner = $derived(group.combinator === 'AND' ? 'and' : 'or');
	const summary = $derived(
		`${group.negate ? 'Exclude people matching ' : 'Match '}${group.combinator === 'AND' ? 'all' : 'any'} of the following`
	);

	function addRule() {
		group.children.push(makeRule('location', 'is', 'New York, NY'));
	}
	function addGroup() {
		group.children.push(makeGroup(group.combinator === 'AND' ? 'OR' : 'AND', [makeRule('level', 'in', ['M1', 'M2'])]));
	}
	function removeAt(i: number) {
		group.children.splice(i, 1);
	}

	const segBtn = 'h-6 px-2 text-[11px] font-semibold tracking-wide rounded-[5px] transition-colors';
</script>

<div
	class={cn(
		'rounded-lg border',
		depth === 0 ? 'bg-surface/60' : 'bg-background',
		group.negate ? 'border-red-200' : group.combinator === 'OR' ? 'border-violet-200' : 'border-border'
	)}
>
	<div class="flex flex-wrap items-center gap-2 border-b px-2 py-1.5">
		<div class="inline-flex items-center rounded-md border bg-background p-0.5" role="group" aria-label="Group logic">
			<button
				type="button"
				class={cn(segBtn, group.combinator === 'AND' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
				aria-pressed={group.combinator === 'AND'}
				onclick={() => (group.combinator = 'AND')}>AND</button
			>
			<button
				type="button"
				class={cn(segBtn, group.combinator === 'OR' ? 'bg-violet-600 text-white' : 'text-muted-foreground hover:text-foreground')}
				aria-pressed={group.combinator === 'OR'}
				onclick={() => (group.combinator = 'OR')}>OR</button
			>
			<span class="mx-0.5 h-4 w-px bg-border"></span>
			<button
				type="button"
				class={cn(segBtn, group.negate ? 'bg-red-600 text-white' : 'text-muted-foreground hover:text-foreground')}
				aria-pressed={group.negate}
				title="NOT — invert this group"
				onclick={() => (group.negate = !group.negate)}>NOT</button
			>
		</div>
		<span class="min-w-0 truncate text-xs text-muted-foreground">{summary}</span>
		{#if onremove}
			<button
				type="button"
				class="ml-auto rounded-md p-1 text-muted-foreground hover:bg-red-50 hover:text-red-600 focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none"
				aria-label="Remove group"
				onclick={onremove}
			>
				<Trash class="size-3.5" />
			</button>
		{/if}
	</div>

	<div class="space-y-0 p-2">
		{#each group.children as child, i (child.id)}
			{#if i > 0}
				<div class="flex items-center gap-2 py-1 pl-3">
					<span
						class={cn(
							'rounded px-1.5 py-px text-[10px] font-semibold tracking-wider uppercase',
							group.combinator === 'OR' ? 'bg-violet-50 text-violet-700' : 'bg-muted text-muted-foreground'
						)}>{joiner}</span
					>
					<span class="h-px flex-1 bg-border/70"></span>
				</div>
			{/if}
			{#if child.kind === 'rule'}
				<RuleRow rule={child} onremove={() => removeAt(i)} />
			{:else}
				<RuleGroup group={child} depth={depth + 1} onremove={() => removeAt(i)} />
			{/if}
		{:else}
			<div class="rounded-md border border-dashed px-3 py-3 text-center text-xs text-muted-foreground">
				No conditions — {depth === 0 ? 'everyone in the directory matches' : 'this group matches everyone'}.
			</div>
		{/each}

		<div class="flex flex-wrap gap-1.5 pt-2">
			<Button variant="ghost" size="xs" onclick={addRule}><Plus /> Add condition</Button>
			{#if depth < 3}
				<Button variant="ghost" size="xs" onclick={addGroup}><GitBranchPlus /> Add nested group</Button>
			{/if}
		</div>
	</div>
</div>
