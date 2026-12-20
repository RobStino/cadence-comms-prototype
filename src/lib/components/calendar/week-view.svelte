<script lang="ts">
	import { comms } from '$lib/stores/comms.svelte';
	import { addDays, isWeekend, WEEKDAYS, startOfWeek, formatTime, timeOf } from '$lib/data/dates';
	import { TODAY, NOW } from '$lib/data/clock';
	import MessageChip from './message-chip.svelte';
	import PlaceholderChip from './placeholder-chip.svelte';
	import MomentStrip from './moment-strip.svelte';
	import DayAlerts from './day-alerts.svelte';
	import { planner } from './planner.svelte';
	import { cn } from '$lib/utils';

	const FIRST = 7;
	const LAST = 19;
	const hours = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);
	const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;
	const clamp = (time: string) => Math.min(LAST, Math.max(FIRST, Number(time.slice(0, 2))));

	const days = $derived(Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(planner.cursor), i)));
	let over = $state<string | null>(null);
	const nowHour = Number(NOW.slice(11, 13));
</script>

<div class="overflow-x-auto rounded-lg border bg-background scrollbar-thin">
	<div class="grid min-w-[880px] grid-cols-[3.25rem_repeat(7,minmax(0,1fr))]">
		<!-- Day headers -->
		<div class="sticky left-0 z-10 border-r border-b bg-surface"></div>
		{#each days as day, i (day)}
			{const count = $derived((planner.entriesByDay.get(day) ?? []).length)}
			<div class={cn('min-w-0 space-y-1 border-b bg-surface p-1.5', i < 6 && 'border-r', isWeekend(day) && 'bg-zinc-100/60')}>
				<button type="button" class="flex w-full items-baseline gap-1.5 rounded text-left hover:text-foreground" onclick={() => planner.openDay(day)}>
					<span class="text-[11px] font-medium text-muted-foreground">{WEEKDAYS[(i + 1) % 7]}</span>
					<span class={cn('text-sm font-semibold tabular-nums', day === TODAY && 'rounded-full bg-brand px-1.5 text-brand-foreground')}>{Number(day.slice(8))}</span>
					{#if count}
						<span class={cn('ml-auto rounded px-1 text-[10px] font-medium tabular-nums', count >= 3 ? 'bg-amber-100 text-amber-800' : 'text-muted-foreground')}>
							{count} msg{count > 1 ? 's' : ''}
						</span>
					{/if}
				</button>
				<div class="min-h-4"><DayAlerts {day} /></div>
				{#if comms.showMoments}<MomentStrip moments={comms.momentsOn(day)} {day} />{/if}
			</div>
		{/each}

		<!-- Hour rows -->
		{#each hours as h (h)}
			<div class="sticky left-0 z-10 border-r border-b bg-background px-1.5 pt-1 text-right text-[10px] text-muted-foreground tabular-nums">
				{h === FIRST ? `≤${formatTime(hh(h))}` : h === LAST ? `≥${formatTime(hh(h))}` : formatTime(hh(h))}
			</div>
			{#each days as day, i (day)}
				{const key = $derived(`${day}T${hh(h)}`)}
				{const entries = $derived((planner.entriesByDay.get(day) ?? []).filter((e) => clamp(e.time) === h))}
				{const holds = $derived((planner.placeholdersByDay.get(day) ?? []).filter((p) => clamp(timeOf(p.slotAt)) === h))}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					class={cn(
						'relative flex min-h-12 min-w-0 flex-col gap-1 border-b p-1 transition-colors',
						i < 6 && 'border-r',
						isWeekend(day) && 'bg-surface/60',
						(h < 9 || h >= 18) && 'bg-surface/40',
						over === key && 'bg-brand/5 ring-2 ring-brand/40 ring-inset'
					)}
					ondragover={(e) => {
						if (!planner.dragging) return;
						e.preventDefault();
						over = key;
					}}
					ondragleave={() => over === key && (over = null)}
					ondrop={(e) => {
						e.preventDefault();
						over = null;
						planner.drop({ date: day, time: hh(h) });
					}}
				>
					{#if day === TODAY && h === nowHour}
						<div class="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-red-500/70" aria-hidden="true">
							<span class="absolute -top-[3px] -left-[3px] size-[7px] rounded-full bg-red-500"></span>
						</div>
					{/if}
					{#each entries as e (e.key)}<MessageChip entry={e} variant="week" />{/each}
					{#each holds as p (p.id)}<PlaceholderChip {p} variant="week" />{/each}
				</div>
			{/each}
		{/each}
	</div>
</div>
