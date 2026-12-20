<script lang="ts">
	import SquareDashed from 'lucide-svelte/icons/square-dashed';
	import Hourglass from 'lucide-svelte/icons/hourglass';
	import type { PlaceholderItem } from '$lib/types';
	import { getEmployee } from '$lib/data/employees';
	import { formatDay, formatTime, timeOf, dayOf } from '$lib/data/dates';
	import { placeholderRisk } from '$lib/data/comms-logic';
	import { planner } from './planner.svelte';
	import { cn } from '$lib/utils';

	let { p, variant = 'month' }: { p: PlaceholderItem; variant?: 'month' | 'week' | 'day' } = $props();

	const risk = $derived(placeholderRisk(p));
	const hl = $derived(planner.placeholderHighlight(p));
	const owner = $derived(getEmployee(p.ownerId));

	function ondragstart(e: DragEvent) {
		planner.dragging = { kind: 'placeholder', id: p.id, fromDate: dayOf(p.slotAt) };
		e.dataTransfer?.setData('text/plain', p.id);
		if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
	}
</script>

<div
	role="button"
	tabindex="0"
	onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), (e.currentTarget as HTMLElement).click())}
	draggable="true"
	{ondragstart}
	ondragend={() => (planner.dragging = null)}
	onclick={(e) => {
		e.stopPropagation();
		planner.selection = { kind: 'placeholder', id: p.id };
	}}
	class={cn(
		'flex w-full min-w-0 cursor-grab flex-col rounded-md border border-dashed border-foreground/25 bg-surface text-left outline-none hover:border-foreground/40 focus-visible:ring-[3px] focus-visible:ring-ring/40 active:cursor-grabbing',
		variant === 'month' ? 'px-1.5 py-1' : 'px-2 py-1.5',
		hl === false && 'opacity-30 hover:opacity-70',
		hl === true && 'border-brand/50',
		planner.dragging?.id === p.id && 'opacity-40'
	)}
	aria-label={`Placeholder: ${p.title}, owner ${owner?.name}, needed by ${formatDay(p.neededBy)}`}
>
	<span class="flex items-center gap-1 text-[10px] text-muted-foreground">
		<SquareDashed class="size-3 shrink-0" />
		<span class="tabular-nums">{formatTime(timeOf(p.slotAt))}</span>
		<span class="font-medium tracking-wide uppercase">Hold</span>
	</span>
	<span class={cn('truncate font-medium text-foreground/80', variant === 'month' ? 'text-[11px] leading-4' : 'text-xs')}>{p.title}</span>
	{#if variant !== 'month'}
		<span class="mt-0.5 truncate text-[10px] text-muted-foreground">{owner?.name}</span>
	{/if}
	<span class={cn('mt-0.5 inline-flex items-center gap-1 text-[10px]', risk.atRisk ? 'font-medium text-red-700' : 'text-muted-foreground')}>
		<Hourglass class="size-2.5 shrink-0" /> Needed by {formatDay(p.neededBy)}
	</span>
</div>
