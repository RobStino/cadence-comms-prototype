<script lang="ts">
	import { base } from '$app/paths';
	import CalendarDays from 'lucide-svelte/icons/calendar-days';
	import Kanban from 'lucide-svelte/icons/kanban';
	import List from 'lucide-svelte/icons/list';
	import ChevronLeft from 'lucide-svelte/icons/chevron-left';
	import ChevronRight from 'lucide-svelte/icons/chevron-right';
	import Plus from 'lucide-svelte/icons/plus';
	import SquareDashed from 'lucide-svelte/icons/square-dashed';
	import Flag from 'lucide-svelte/icons/flag';
	import { Button } from '$lib/components/ui/button';
	import { Switch } from '$lib/components/ui/switch';
	import OverlaySelect from './overlay-select.svelte';
	import { comms } from '$lib/stores/comms.svelte';
	import { addDays, formatDay, formatMonth, startOfWeek } from '$lib/data/dates';
	import { TODAY } from '$lib/data/clock';
	import { planner, type CalMode, type ViewKind } from './planner.svelte';
	import { cn } from '$lib/utils';

	const VIEWS: { key: ViewKind; label: string; icon: typeof CalendarDays; kbd: string }[] = [
		{ key: 'calendar', label: 'Calendar', icon: CalendarDays, kbd: 'C' },
		{ key: 'board', label: 'Board', icon: Kanban, kbd: 'B' },
		{ key: 'list', label: 'List', icon: List, kbd: 'L' }
	];
	const MODES: { key: CalMode; label: string; kbd: string }[] = [
		{ key: 'month', label: 'Month', kbd: 'M' },
		{ key: 'week', label: 'Week', kbd: 'W' },
		{ key: 'day', label: 'Day', kbd: 'D' }
	];

	const title = $derived.by(() => {
		const c = planner.cursor;
		if (planner.mode === 'month') return formatMonth(c);
		if (planner.mode === 'day') return formatDay(c, { weekday: true, year: true });
		const s = startOfWeek(c);
		const e = addDays(s, 6);
		return `${formatDay(s)} – ${s.slice(5, 7) === e.slice(5, 7) ? Number(e.slice(8)) : formatDay(e)}, ${e.slice(0, 4)}`;
	});

	const seg = 'inline-flex h-7 items-center gap-1.5 rounded-[5px] px-2 text-xs font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40';
	const segOn = 'bg-background text-foreground shadow-xs ring-1 ring-border';
	const segOff = 'text-muted-foreground hover:text-foreground';
</script>

<div class="flex flex-wrap items-center gap-2">
	<!-- View switcher -->
	<div class="inline-flex items-center gap-0.5 rounded-md bg-muted p-0.5" role="tablist" aria-label="View">
		{#each VIEWS as v (v.key)}
			<button
				type="button"
				role="tab"
				aria-selected={planner.view === v.key}
				class={cn(seg, planner.view === v.key ? segOn : segOff)}
				onclick={() => (planner.view = v.key)}
				title={`${v.label} (${v.kbd})`}
			>
				<v.icon class="size-3.5" /><span class="hidden sm:inline">{v.label}</span>
			</button>
		{/each}
	</div>

	{#if planner.view === 'calendar'}
		<div class="inline-flex items-center gap-0.5 rounded-md border p-0.5" role="tablist" aria-label="Calendar range">
			{#each MODES as m (m.key)}
				<button
					type="button"
					role="tab"
					aria-selected={planner.mode === m.key}
					class={cn(seg, 'h-6', planner.mode === m.key ? 'bg-accent text-foreground' : segOff)}
					onclick={() => (planner.mode = m.key)}
					title={`${m.label} (${m.kbd})`}
				>
					{m.label}
				</button>
			{/each}
		</div>

		<div class="flex items-center gap-1">
			<Button variant="outline" size="icon-sm" onclick={() => planner.step(-1)} aria-label="Previous" title="Previous (←)"><ChevronLeft /></Button>
			<Button variant="outline" size="icon-sm" onclick={() => planner.step(1)} aria-label="Next" title="Next (→)"><ChevronRight /></Button>
			<Button
				variant="outline"
				size="sm"
				class={cn(planner.cursor === TODAY && 'text-muted-foreground')}
				onclick={() => planner.today()}
				title="Jump to today (T)"
			>
				Today · {formatDay(TODAY)}
			</Button>
			<h2 class="ml-1 text-sm font-semibold tracking-tight tabular-nums">{title}</h2>
		</div>
	{/if}

	<div class="ml-auto flex flex-wrap items-center gap-2">
		<OverlaySelect />
		<label
			class={cn(
				'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border px-2 text-xs font-medium select-none',
				comms.showMoments ? 'text-foreground' : 'text-muted-foreground'
			)}
			title="Company moments layer"
		>
			<Flag class="size-3.5" />
			<span class="hidden lg:inline">Moments</span>
			<Switch bind:checked={comms.showMoments} aria-label="Show company moments" />
		</label>
		<Button variant="outline" size="sm" onclick={() => planner.openPlaceholderDialog()} title="Reserve a slot (P)">
			<SquareDashed /> <span class="hidden sm:inline">Placeholder</span>
		</Button>
		<Button size="sm" href={`${base}/composer?new=1`} title="New message (N)">
			<Plus /> <span class="hidden sm:inline">New message</span>
		</Button>
	</div>
</div>
