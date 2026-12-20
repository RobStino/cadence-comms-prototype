<script lang="ts">
	import Gauge from 'lucide-svelte/icons/gauge';
	import { addDays, formatDay, monthGrid, startOfWeek } from '$lib/data/dates';
	import { TODAY } from '$lib/data/clock';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { planner } from './planner.svelte';
	import { LOAD_META } from './ui';
	import { cn } from '$lib/utils';

	const SCALE = 8;

	const weeks = $derived.by(() => {
		if (planner.view === 'calendar' && planner.mode === 'month') {
			const grid = monthGrid(planner.cursor);
			const month = planner.cursor.slice(0, 7);
			return [0, 7, 14, 21, 28, 35].map((i) => grid[i]!).filter((w) => w.startsWith(month) || addDays(w, 6).startsWith(month));
		}
		if (planner.view === 'calendar') {
			const w = startOfWeek(planner.cursor);
			return [-7, 0, 7, 14].map((d) => addDays(w, d));
		}
		const w = startOfWeek(TODAY);
		return [0, 7, 14, 21, 28].map((d) => addDays(w, d));
	});

	const loads = $derived(weeks.map((w) => ({ week: w, ...planner.weekLoad(w) })));
	/** Focus the cursor's week — unless its working days are already over, then the next upcoming week. */
	const focus = $derived.by(() => {
		const upcoming = loads.filter((l) => addDays(l.week, 4) >= TODAY);
		const cur = startOfWeek(planner.view === 'calendar' ? planner.cursor : TODAY);
		return upcoming.find((l) => l.week === cur) ?? upcoming[0] ?? loads[loads.length - 1];
	});
	const aud = $derived(planner.overlayAudience);
</script>

{#if aud && focus}
	<div class="flex flex-col gap-2 rounded-lg border border-brand/25 bg-brand/[0.03] px-3 py-2 md:flex-row md:items-center md:gap-4">
		<div class="flex min-w-0 items-center gap-2 text-xs">
			<Gauge class="size-4 shrink-0 text-brand" />
			<span class="min-w-0">
				<span class="font-semibold">Week of {formatDay(focus.week)}:</span>
				<span class="tabular-nums">{focus.count} message{focus.count === 1 ? '' : 's'}</span> to
				<span class="font-medium">{aud.name}</span>
				<span class="text-muted-foreground">({audienceStore.size(aud.id)} people)</span>
				· <span class={cn('font-semibold', LOAD_META[focus.level].text)}>{LOAD_META[focus.level].label}</span>
			</span>
		</div>
		<div class="flex flex-1 items-end gap-1.5 md:justify-end" role="group" aria-label="Weekly load">
			{#each loads as l (l.week)}
				<button
					type="button"
					class={cn(
						'group flex w-16 flex-col gap-1 rounded-md px-1.5 py-1 text-left outline-none hover:bg-background focus-visible:ring-2 focus-visible:ring-ring/40',
						l.week === focus.week && 'bg-background ring-1 ring-border'
					)}
					title={`Week of ${formatDay(l.week)}: ${l.count} messages · ${LOAD_META[l.level].label}`}
					onclick={() => {
						planner.view = 'calendar';
						planner.mode = 'week';
						planner.cursor = l.week;
					}}
				>
					<span class="flex items-baseline justify-between text-[10px] text-muted-foreground">
						<span>{formatDay(l.week)}</span>
						<span class={cn('font-semibold tabular-nums', LOAD_META[l.level].text)}>{l.count}</span>
					</span>
					<span class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
						<span class={cn('block h-full rounded-full', LOAD_META[l.level].bar)} style:width={`${Math.min(100, (l.count / SCALE) * 100)}%`}></span>
					</span>
				</button>
			{/each}
		</div>
	</div>
{/if}
