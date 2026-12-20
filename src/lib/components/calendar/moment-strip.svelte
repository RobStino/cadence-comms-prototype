<script lang="ts">
	import type { CompanyMoment } from '$lib/types';
	import { MOMENT_META } from '$lib/data/meta';
	import { formatTime, weekday, formatDay } from '$lib/data/dates';
	import { planner } from './planner.svelte';
	import { cn } from '$lib/utils';

	let { moments, day, compact = false }: { moments: CompanyMoment[]; day?: string; compact?: boolean } = $props();

	/** Multi-day moments show a full label on their first day (and each Monday); other days get a slim continuation bar. */
	const isContinuation = (mo: CompanyMoment) => !!(day && mo.endDate && day !== mo.date && weekday(day) !== 1);
</script>

{#if moments.length}
	<div class="flex flex-col gap-0.5">
		{#each moments as mo (mo.id)}
			<button
				type="button"
				onclick={(e) => {
					e.stopPropagation();
					planner.selection = { kind: 'moment', id: mo.id };
				}}
				class={cn(
					'flex w-full min-w-0 items-center gap-1 truncate rounded border text-left font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
					MOMENT_META[mo.kind].tone,
					isContinuation(mo) ? 'h-1.5 px-0 opacity-70 hover:opacity-100' : 'px-1 text-[10px] leading-4'
				)}
				title={`${MOMENT_META[mo.kind].label}: ${mo.title}${mo.endDate ? ` (${formatDay(mo.date)} – ${formatDay(mo.endDate)})` : ''}${mo.countries.length ? ` · ${mo.countries.length} countries` : ''}`}
				aria-label={mo.title}
			>
				{#if !isContinuation(mo)}
					{#if mo.time && !compact}<span class="opacity-70 tabular-nums">{formatTime(mo.time)}</span>{/if}
					<span class="truncate">{mo.title}</span>
				{/if}
			</button>
		{/each}
	</div>
{/if}
