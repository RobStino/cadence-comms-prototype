<script lang="ts">
	import { comms } from '$lib/stores/comms.svelte';
	import { monthGrid, isWeekend, WEEKDAYS } from '$lib/data/dates';
	import { STATUS_META } from '$lib/data/meta';
	import { TODAY } from '$lib/data/clock';
	import MessageChip from './message-chip.svelte';
	import PlaceholderChip from './placeholder-chip.svelte';
	import MomentStrip from './moment-strip.svelte';
	import DayAlerts from './day-alerts.svelte';
	import { planner } from './planner.svelte';
	import { cn } from '$lib/utils';

	const MAX = 3;
	const days = $derived(monthGrid(planner.cursor));
	const month = $derived(planner.cursor.slice(0, 7));
	const headers = [1, 2, 3, 4, 5, 6, 0].map((i) => WEEKDAYS[i]!);

	let overDay = $state<string | null>(null);
</script>

<div class="overflow-hidden rounded-lg border bg-background">
	<div class="grid grid-cols-7 border-b bg-surface">
		{#each headers as h (h)}
			<div class="px-2 py-1.5 text-[11px] font-medium text-muted-foreground">
				<span class="sm:hidden">{h.slice(0, 1)}</span><span class="hidden sm:inline">{h}</span>
			</div>
		{/each}
	</div>
	<div class="grid grid-cols-7">
		{#each days as day, i (day)}
			{const entries = $derived(planner.entriesByDay.get(day) ?? [])}
			{const holds = $derived(planner.placeholdersByDay.get(day) ?? [])}
			{const moments = $derived(comms.showMoments ? comms.momentsOn(day) : [])}
			{const inMonth = $derived(day.startsWith(month))}
			{const total = $derived(entries.length + holds.length)}
			{const more = $derived(total - Math.min(entries.length, MAX) - Math.min(holds.length, Math.max(0, MAX - entries.length)))}
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				class={cn(
					'group/cell relative flex min-h-16 min-w-0 flex-col gap-1 border-border p-1 transition-colors sm:min-h-28 sm:p-1.5',
					i % 7 !== 6 && 'border-r',
					i < 35 && 'border-b',
					!inMonth && 'bg-surface/70',
					isWeekend(day) && inMonth && 'bg-surface/40',
					overDay === day && 'bg-brand/5 ring-2 ring-brand/40 ring-inset'
				)}
				ondragover={(e) => {
					if (!planner.dragging) return;
					e.preventDefault();
					overDay = day;
				}}
				ondragleave={() => overDay === day && (overDay = null)}
				ondrop={(e) => {
					e.preventDefault();
					overDay = null;
					planner.drop({ date: day });
				}}
			>
				<div class="flex items-start justify-between gap-1">
					<button
						type="button"
						class={cn(
							'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs tabular-nums outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/40',
							!inMonth && 'text-muted-foreground/60',
							day === TODAY && 'bg-brand font-semibold text-brand-foreground hover:bg-brand/90'
						)}
						onclick={() => planner.openDay(day)}
						aria-label={`Open ${day} in day view`}
					>
						{Number(day.slice(8))}
					</button>
					<div class="hidden min-w-0 sm:block"><DayAlerts {day} /></div>
					{#if planner.dayAlerts.get(day)?.length}
						<span class="mt-1 size-1.5 rounded-full bg-amber-500 sm:hidden" aria-hidden="true"></span>
					{/if}
				</div>

				<!-- Phone: compact dots; tapping opens day view -->
				<button type="button" class="flex flex-1 flex-wrap content-start gap-0.5 sm:hidden" onclick={() => planner.openDay(day)} aria-label={`${total} items on ${day}`}>
					{#if moments.length}<span class="h-1 w-full rounded-full bg-indigo-300"></span>{/if}
					{#each entries.slice(0, 6) as e (e.key)}
						{const m = $derived(comms.get(e.messageId)!)}
						<span class={cn('size-1.5 rounded-full', STATUS_META[comms.entryStatus(m, e)].dot, planner.highlight(m.id) === false && 'opacity-25')}></span>
					{/each}
					{#each holds as h (h.id)}<span class="size-1.5 rounded-full border border-dashed border-foreground/50"></span>{/each}
				</button>

				<div class="hidden min-w-0 flex-col gap-1 sm:flex">
					<MomentStrip {moments} {day} compact />
					{#each entries.slice(0, MAX) as e (e.key)}
						<MessageChip entry={e} />
					{/each}
					{#each holds.slice(0, Math.max(0, MAX - entries.length)) as h (h.id)}
						<PlaceholderChip p={h} />
					{/each}
					{#if more > 0}
						<button
							type="button"
							class="rounded px-1 text-left text-[11px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
							onclick={() => planner.openDay(day)}
						>
							+{more} more
						</button>
					{/if}
				</div>
			</div>
		{/each}
	</div>
</div>
