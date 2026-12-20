<script lang="ts">
	import Flame from 'lucide-svelte/icons/flame';
	import Layers from 'lucide-svelte/icons/layers';
	import PartyPopper from 'lucide-svelte/icons/party-popper';
	import CalendarX from 'lucide-svelte/icons/calendar-x';
	import Moon from 'lucide-svelte/icons/moon';
	import Users from 'lucide-svelte/icons/users';
	import * as Popover from '$lib/components/ui/popover';
	import { comms } from '$lib/stores/comms.svelte';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { formatDay, formatTime, timeOf } from '$lib/data/dates';
	import { STATUS_META } from '$lib/data/meta';
	import { planner, type DayAlert } from './planner.svelte';
	import { ALERT_META } from './ui';
	import TagChip from './tag-chip.svelte';
	import { cn } from '$lib/utils';

	let { day, compact = false }: { day: string; compact?: boolean } = $props();

	const alerts = $derived(planner.dayAlerts.get(day) ?? []);
	const ICONS = { fatigue: Flame, topic: Layers, holiday: PartyPopper, weekend: CalendarX, quiet: Moon };

	/** Collapse to one pill per kind for the cell; the popover lists every alert. */
	const kinds = $derived([...new Set(alerts.map((a) => a.kind))]);

	function sharedTags(a: DayAlert): string[] {
		if (a.kind !== 'topic') return [];
		const [x, y] = a.messageIds.map((id) => comms.get(id));
		return x && y ? x.tags.filter((t) => y.tags.includes(t)) : [];
	}
</script>

{#if alerts.length}
	<Popover.Root>
		<Popover.Trigger
			class="flex max-w-full flex-wrap items-center gap-0.5 rounded outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
			onclick={(e: MouseEvent) => e.stopPropagation()}
			aria-label={`${alerts.length} warning${alerts.length > 1 ? 's' : ''} on ${formatDay(day)}`}
		>
			{#each kinds as k (k)}
				{const Icon = $derived(ICONS[k])}
				<span class={cn('inline-flex h-4 items-center gap-0.5 rounded border px-1 text-[10px] leading-none font-medium', ALERT_META[k].tone)}>
					<Icon class="size-2.5" />
					{#if !compact}<span class="hidden xl:inline">{ALERT_META[k].label}</span>{/if}
				</span>
			{/each}
		</Popover.Trigger>
		<Popover.Content class="w-80 p-0" align="start">
			<div class="border-b px-3 py-2 text-xs font-semibold">
				{formatDay(day, { weekday: true })} · {alerts.length} warning{alerts.length > 1 ? 's' : ''}
			</div>
			<div class="max-h-80 divide-y overflow-y-auto scrollbar-thin">
				{#each alerts as a, i (i)}
					{const Icon = $derived(ICONS[a.kind])}
					<div class="space-y-1.5 px-3 py-2.5">
						<div class="flex items-center gap-1.5">
							<span class={cn('inline-flex items-center gap-1 rounded border px-1.5 py-px text-[10px] font-semibold', ALERT_META[a.kind].tone)}>
								<Icon class="size-3" />{ALERT_META[a.kind].label}
							</span>
							{#if a.peopleAffected}
								<span class="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><Users class="size-3" />{a.peopleAffected} people</span>
							{/if}
						</div>
						<p class="text-xs leading-snug">{a.text}</p>
						{#if a.detail}<p class="text-[11px] leading-snug text-muted-foreground">{a.detail}</p>{/if}
						{#if sharedTags(a).length}
							<div class="flex flex-wrap gap-1">{#each sharedTags(a) as t (t)}<TagChip tag={t} />{/each}</div>
						{/if}
						<ul class="space-y-0.5">
							{#each a.messageIds as id (id)}
								{const m = $derived(comms.get(id))}
								{#if m}
									<li>
										<button
											type="button"
											class="flex w-full items-center gap-1.5 rounded px-1 py-0.5 text-left text-[11px] hover:bg-accent"
											onclick={() => (planner.selection = { kind: 'message', id, date: day })}
										>
											<span class={cn('size-1.5 shrink-0 rounded-full', STATUS_META[m.status].dot)}></span>
											<span class="text-muted-foreground tabular-nums">{m.scheduledAt ? formatTime(timeOf(m.scheduledAt)) : ''}</span>
											<span class="truncate font-medium">{m.title}</span>
											<span class="ml-auto shrink-0 text-muted-foreground">{audienceStore.get(m.audienceId)?.name}</span>
										</button>
									</li>
								{/if}
							{/each}
						</ul>
					</div>
				{/each}
			</div>
		</Popover.Content>
	</Popover.Root>
{/if}
