<script lang="ts">
	import AlertTriangle from 'lucide-svelte/icons/triangle-alert';
	import Flame from 'lucide-svelte/icons/flame';
	import SquareDashed from 'lucide-svelte/icons/square-dashed';
	import Keyboard from 'lucide-svelte/icons/keyboard';
	import PageHeader from '$lib/components/common/page-header.svelte';
	import * as Popover from '$lib/components/ui/popover';
	import ControlBar from '$lib/components/calendar/control-bar.svelte';
	import FilterBar from '$lib/components/calendar/filter-bar.svelte';
	import LoadIndicator from '$lib/components/calendar/load-indicator.svelte';
	import MonthView from '$lib/components/calendar/month-view.svelte';
	import WeekView from '$lib/components/calendar/week-view.svelte';
	import DayView from '$lib/components/calendar/day-view.svelte';
	import BoardView from '$lib/components/calendar/board-view.svelte';
	import ListView from '$lib/components/calendar/list-view.svelte';
	import DetailSheet from '$lib/components/calendar/detail-sheet.svelte';
	import PlaceholderDialog from '$lib/components/calendar/placeholder-dialog.svelte';
	import GateDialog from '$lib/components/calendar/gate-dialog.svelte';
	import { planner } from '$lib/components/calendar/planner.svelte';
	import { comms } from '$lib/stores/comms.svelte';
	import { TODAY } from '$lib/data/clock';
	import { dayOf } from '$lib/data/dates';

	let searchEl = $state<HTMLInputElement | null>(null);

	const upcomingCollisions = $derived(comms.collisions.filter((c) => c.date >= TODAY && c.kind !== 'fatigue_week'));
	const atRiskCount = $derived(comms.atRisk.length + comms.atRiskPlaceholders.length);
	const firstRisk = $derived(comms.atRisk[0]?.message);

	const SHORTCUTS = [
		['C / B / L', 'Calendar, Board, List'],
		['M / W / D', 'Month, Week, Day'],
		['← / →', 'Previous / next period'],
		['T', 'Jump to today'],
		['/', 'Search'],
		['P', 'New placeholder'],
		['N', 'New message'],
		['Esc', 'Clear overlay / close']
	] as const;

	function onKeydown(e: KeyboardEvent) {
		const t = e.target as HTMLElement | null;
		if (t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		if (document.querySelector('[role="dialog"]')) return;
		const k = e.key.toLowerCase();
		const cal = (mode: typeof planner.mode) => {
			planner.view = 'calendar';
			planner.mode = mode;
		};
		const map: Record<string, () => void> = {
			c: () => (planner.view = 'calendar'),
			b: () => (planner.view = 'board'),
			l: () => (planner.view = 'list'),
			m: () => cal('month'),
			w: () => cal('week'),
			d: () => cal('day'),
			t: () => planner.today(),
			p: () => planner.openPlaceholderDialog(),
			'/': () => searchEl?.focus(),
			arrowleft: () => planner.view === 'calendar' && planner.step(-1),
			arrowright: () => planner.view === 'calendar' && planner.step(1),
			escape: () => (comms.overlayAudienceId = null)
		};
		const fn = map[k];
		if (fn) {
			e.preventDefault();
			fn();
		}
	}
</script>

<svelte:window onkeydown={onKeydown} />

<PageHeader title="Comms Calendar" description="Everything planned across Slack, Teams and email — spot collisions and shape the rhythm.">
	{#snippet actions()}
		<div class="flex flex-wrap items-center gap-1.5 text-[11px]">
			{#if atRiskCount}
				<button
					type="button"
					class="inline-flex h-6 items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 font-medium text-red-700 hover:bg-red-100"
					onclick={() => firstRisk?.scheduledAt && planner.openDay(dayOf(firstRisk.scheduledAt))}
				>
					<AlertTriangle class="size-3" />{atRiskCount} at risk
				</button>
			{/if}
			{#if upcomingCollisions.length}
				<button
					type="button"
					class="inline-flex h-6 items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 font-medium text-amber-800 hover:bg-amber-100"
					onclick={() => planner.openDay(upcomingCollisions[0]!.date)}
				>
					<Flame class="size-3" />{upcomingCollisions.length} collision{upcomingCollisions.length > 1 ? 's' : ''}
				</button>
			{/if}
			<span class="inline-flex h-6 items-center gap-1 rounded-md border px-2 text-muted-foreground">
				<SquareDashed class="size-3" />{comms.placeholders.length} holds
			</span>
			<Popover.Root>
				<Popover.Trigger class="hidden h-6 items-center gap-1 rounded-md border px-2 text-muted-foreground hover:bg-accent md:inline-flex" aria-label="Keyboard shortcuts">
					<Keyboard class="size-3" />
				</Popover.Trigger>
				<Popover.Content class="w-60 p-2" align="end">
					<div class="mb-1.5 px-1 text-xs font-semibold">Keyboard shortcuts</div>
					<dl class="space-y-1">
						{#each SHORTCUTS as [k, label] (k)}
							<div class="flex items-center justify-between gap-2 px-1 text-xs">
								<dt class="text-muted-foreground">{label}</dt>
								<dd><kbd class="rounded border bg-muted px-1.5 font-sans text-[10px]">{k}</kbd></dd>
							</div>
						{/each}
					</dl>
				</Popover.Content>
			</Popover.Root>
		</div>
	{/snippet}
</PageHeader>

<div class="space-y-3 p-4 md:p-6">
	<ControlBar />
	<FilterBar bind:searchEl />
	<LoadIndicator />

	{#if planner.view === 'calendar'}
		{#if planner.mode === 'month'}
			<MonthView />
		{:else if planner.mode === 'week'}
			<WeekView />
		{:else}
			<DayView />
		{/if}
		<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
			<span class="inline-flex items-center gap-1.5"><span class="h-3 w-5 rounded border bg-background shadow-xs"></span>Message</span>
			<span class="inline-flex items-center gap-1.5"><span class="h-3 w-5 rounded border border-dashed border-foreground/30 bg-surface"></span>Placeholder</span>
			<span class="inline-flex items-center gap-1.5"><span class="h-3 w-5 rounded border border-indigo-200 bg-indigo-50"></span>Company moment</span>
			<span class="inline-flex items-center gap-1.5"><AlertTriangle class="size-3 text-red-600" />At risk</span>
			<span class="hidden sm:inline">Drag messages and holds between days to reschedule.</span>
		</div>
	{:else if planner.view === 'board'}
		<BoardView />
	{:else}
		<ListView />
	{/if}
</div>

<DetailSheet />
<PlaceholderDialog />
<GateDialog />
