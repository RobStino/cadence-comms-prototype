<script lang="ts">
	import AlertTriangle from 'lucide-svelte/icons/triangle-alert';
	import CircleCheck from 'lucide-svelte/icons/circle-check';
	import Clock from 'lucide-svelte/icons/clock';
	import Plus from 'lucide-svelte/icons/plus';
	import { comms } from '$lib/stores/comms.svelte';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { formatDay, formatTime, timeOf, isWeekend } from '$lib/data/dates';
	import { MOMENT_META } from '$lib/data/meta';
	import { TODAY, NOW } from '$lib/data/clock';
	import { placeholderRisk } from '$lib/data/comms-logic';
	import MessageChip from './message-chip.svelte';
	import PlaceholderChip from './placeholder-chip.svelte';
	import { planner } from './planner.svelte';
	import { ALERT_META } from './ui';
	import { Button } from '$lib/components/ui/button';
	import { cn } from '$lib/utils';

	const FIRST = 6;
	const LAST = 21;
	const hours = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);
	const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;
	const clamp = (time: string) => Math.min(LAST, Math.max(FIRST, Number(time.slice(0, 2))));

	const day = $derived(planner.cursor);
	const entries = $derived(planner.entriesByDay.get(day) ?? []);
	const holds = $derived(planner.placeholdersByDay.get(day) ?? []);
	const moments = $derived(comms.momentsOn(day));
	const alerts = $derived(planner.dayAlerts.get(day) ?? []);

	/** Every schedule warning (incl. working hours) for messages sending today. */
	const perMessage = $derived(
		entries
			.map((e) => ({ e, m: comms.get(e.messageId)!, warnings: planner.scheduleWarnings.get(e.messageId) ?? [] }))
			.filter((x) => !x.m.recurrence && x.warnings.length)
	);
	const atRisk = $derived(entries.filter((e) => planner.risk(e.messageId).atRisk));
	const holdRisks = $derived(holds.filter((p) => placeholderRisk(p).atRisk));
	const issueCount = $derived(alerts.length + perMessage.length + atRisk.length + holdRisks.length);

	let over = $state<string | null>(null);
	const nowHour = Number(NOW.slice(11, 13));
</script>

<div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
	<div class="min-w-0 overflow-hidden rounded-lg border bg-background">
		<div class="flex flex-wrap items-center gap-2 border-b bg-surface px-3 py-2">
			<div class="text-sm font-semibold">{formatDay(day, { weekday: true, year: true })}</div>
			{#if day === TODAY}<span class="rounded bg-brand/10 px-1.5 text-[11px] font-medium text-brand">Today</span>{/if}
			{#if isWeekend(day)}<span class="rounded bg-orange-50 px-1.5 text-[11px] font-medium text-orange-800">Weekend</span>{/if}
			<span class="ml-auto text-xs text-muted-foreground">{entries.length} message{entries.length === 1 ? '' : 's'} · {holds.length} hold{holds.length === 1 ? '' : 's'}</span>
		</div>
		{#if comms.showMoments && moments.length}
			<div class="flex flex-wrap gap-1.5 border-b px-3 py-2">
				{#each moments as mo (mo.id)}
					<button type="button" class={cn('rounded-md border px-2 py-0.5 text-[11px] font-medium', MOMENT_META[mo.kind].tone)} onclick={() => (planner.selection = { kind: 'moment', id: mo.id })}>
						<span class="opacity-70">{MOMENT_META[mo.kind].label}{mo.time ? ` · ${formatTime(mo.time)}` : ''} ·</span>
						{mo.title}
					</button>
				{/each}
			</div>
		{/if}
		<div>
			{#each hours as h (h)}
				{const key = $derived(hh(h))}
				{const items = $derived(entries.filter((e) => clamp(e.time) === h))}
				{const slotHolds = $derived(holds.filter((p) => clamp(timeOf(p.slotAt)) === h))}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					class={cn(
						'relative grid min-h-11 grid-cols-[4rem_minmax(0,1fr)] border-b last:border-b-0',
						(h < 8 || h >= 18) && 'bg-surface/50',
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
						planner.drop({ date: day, time: key });
					}}
				>
					<div class="border-r px-2 pt-1.5 text-right text-[11px] text-muted-foreground tabular-nums">{formatTime(key)}</div>
					<div class="flex flex-col gap-1.5 p-1.5">
						{#if day === TODAY && h === nowHour}
							<div class="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-red-500/70" aria-hidden="true"></div>
						{/if}
						{#each items as e (e.key)}<MessageChip entry={e} variant="day" />{/each}
						{#each slotHolds as p (p.id)}<PlaceholderChip {p} variant="day" />{/each}
						{#if !items.length && !slotHolds.length}
							<button
								type="button"
								class="h-full min-h-7 w-full rounded text-left text-[11px] text-transparent hover:bg-accent/60 hover:text-muted-foreground focus-visible:text-muted-foreground"
								onclick={() => planner.openPlaceholderDialog(day, key)}
							>
								+ Reserve {formatTime(key)}
							</button>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	</div>

	<aside class="min-w-0 space-y-3">
		<div class="rounded-lg border bg-background">
			<div class="flex items-center gap-1.5 border-b px-3 py-2 text-xs font-semibold">
				{#if issueCount}
					<AlertTriangle class="size-3.5 text-amber-600" /> {issueCount} thing{issueCount > 1 ? 's' : ''} to check
				{:else}
					<CircleCheck class="size-3.5 text-emerald-600" /> No conflicts on this day
				{/if}
			</div>
			<div class="divide-y">
				{#each alerts as a, i (i)}
					<div class="space-y-1 px-3 py-2.5">
						<span class={cn('inline-flex rounded border px-1.5 py-px text-[10px] font-semibold', ALERT_META[a.kind].tone)}>{ALERT_META[a.kind].label}</span>
						<p class="text-xs leading-snug">{a.text}</p>
						{#if a.detail}<p class="text-[11px] text-muted-foreground">{a.detail}</p>{/if}
					</div>
				{/each}
				{#each atRisk as e (e.key)}
					<button type="button" class="block w-full space-y-0.5 px-3 py-2.5 text-left hover:bg-accent/50" onclick={() => (planner.selection = { kind: 'message', id: e.messageId, date: day })}>
						<span class="inline-flex rounded border border-red-200 bg-red-50 px-1.5 py-px text-[10px] font-semibold text-red-700">At risk</span>
						<p class="text-xs font-medium">{comms.get(e.messageId)?.title}</p>
						<p class="text-[11px] text-red-700">{planner.risk(e.messageId).reason}</p>
					</button>
				{/each}
				{#each holdRisks as p (p.id)}
					<div class="space-y-0.5 px-3 py-2.5">
						<span class="inline-flex rounded border border-dashed px-1.5 py-px text-[10px] font-semibold">Hold</span>
						<p class="text-xs font-medium">{p.title}</p>
						<p class="text-[11px] text-red-700">{placeholderRisk(p).reason}</p>
					</div>
				{/each}
				{#each perMessage as { e, m, warnings } (e.key)}
					<div class="space-y-1 px-3 py-2.5">
						<p class="flex items-center gap-1.5 text-xs font-medium"><Clock class="size-3 text-muted-foreground" />{formatTime(e.time)} · {m.title}</p>
						<ul class="space-y-0.5">
							{#each warnings as w (w.text)}
								<li class={cn('text-[11px] leading-snug', w.severity === 'critical' ? 'text-red-700' : w.severity === 'warning' ? 'text-amber-800' : 'text-muted-foreground')}>
									• {w.text}{#if w.detail}<span class="text-muted-foreground"> — {w.detail}</span>{/if}
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</div>
		</div>

		{#if planner.overlayAudience}
			{const n = $derived(entries.filter((e) => planner.highlight(e.messageId)).length)}
			<div class="rounded-lg border border-brand/30 bg-brand/5 px-3 py-2.5 text-xs">
				<span class="font-semibold">{planner.overlayAudience.name}</span> receives
				<span class="font-semibold tabular-nums">{n}</span> message{n === 1 ? '' : 's'} today
				<span class="text-muted-foreground">({audienceStore.size(planner.overlayAudience.id)} people)</span>
			</div>
		{/if}

		<Button variant="outline" size="sm" class="w-full" onclick={() => planner.openPlaceholderDialog(day)}>
			<Plus /> Reserve a slot on {formatDay(day)}
		</Button>
	</aside>
</div>
