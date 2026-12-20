<script lang="ts">
	import AlertTriangle from 'lucide-svelte/icons/triangle-alert';
	import Repeat from 'lucide-svelte/icons/repeat';
	import Ellipsis from 'lucide-svelte/icons/ellipsis';
	import Lock from 'lucide-svelte/icons/lock';
	import Users from 'lucide-svelte/icons/users';
	import CalendarClock from 'lucide-svelte/icons/calendar-clock';
	import UserCheck from 'lucide-svelte/icons/user-check';
	import type { ChannelKey, Message } from '$lib/types';
	import * as Popover from '$lib/components/ui/popover';
	import TierBadge from '$lib/components/common/tier-badge.svelte';
	import ChannelGlyphs from './channel-glyphs.svelte';
	import TagChip from './tag-chip.svelte';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { getEmployee } from '$lib/data/employees';
	import { BOARD_COLUMNS, STATUS_META } from '$lib/data/meta';
	import { formatDateTime } from '$lib/data/dates';
	import { isProtectedTag, nextOccurrence } from '$lib/data/comms-logic';
	import { planner } from './planner.svelte';
	import { cn } from '$lib/utils';

	let { m, ondragstart, ondragend, dragging = false }: { m: Message; ondragstart: (e: DragEvent) => void; ondragend: () => void; dragging?: boolean } = $props();

	const tier = $derived(planner.tier(m.id));
	const risk = $derived(planner.risk(m.id));
	const hl = $derived(planner.highlight(m.id));
	const when = $derived(m.status === 'sent' ? m.scheduledAt : nextOccurrence(m));
	const channels = $derived((['slack', 'teams', 'email'] as ChannelKey[]).filter((c) => m.channelPlan[c]));
	const tags = $derived([...m.tags].sort((a, b) => Number(isProtectedTag(b)) - Number(isProtectedTag(a))));
	const warnCount = $derived((planner.scheduleWarnings.get(m.id) ?? []).filter((w) => w.severity !== 'info').length);
	let menuOpen = $state(false);
</script>

<div
	draggable="true"
	{ondragstart}
	{ondragend}
	role="button"
	tabindex="0"
	aria-label={`${m.title} — ${STATUS_META[m.status].label}`}
	onclick={() => (planner.selection = { kind: 'message', id: m.id })}
	onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), (e.currentTarget as HTMLElement).click())}
	class={cn(
		'group relative cursor-grab rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 border bg-background p-2.5 shadow-xs transition-[opacity,box-shadow,border-color] hover:border-foreground/20 hover:shadow-sm active:cursor-grabbing',
		risk.atRisk && 'border-red-200',
		hl === true && 'border-brand/50 ring-2 ring-brand/15',
		hl === false && 'opacity-35 hover:opacity-80',
		dragging && 'opacity-40'
	)}
>
	<div class="space-y-2">
		<div class="flex items-start gap-1.5">
			<div class="min-w-0 flex-1 text-[13px] leading-snug font-medium">
				{#if m.recurrence}<Repeat class="mr-0.5 inline size-3 -translate-y-px text-muted-foreground" />{/if}{m.title}
			</div>
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
			<div class="-mt-0.5 -mr-1" onclick={(e) => e.stopPropagation()}>
				<Popover.Root bind:open={menuOpen}>
					<Popover.Trigger class="rounded p-0.5 text-muted-foreground opacity-70 hover:bg-accent hover:text-foreground group-hover:opacity-100" aria-label="Move to…">
						<Ellipsis class="size-4" />
					</Popover.Trigger>
					<Popover.Content class="w-48 p-1" align="end">
						<div class="px-2 pt-1 pb-1.5 text-[11px] font-medium text-muted-foreground">Move to…</div>
						{#each [...BOARD_COLUMNS, 'cancelled' as const] as s (s)}
							<button
								type="button"
								disabled={s === m.status}
								class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent disabled:opacity-40"
								onclick={() => {
									menuOpen = false;
									planner.requestStatus(m.id, s);
								}}
							>
								<span class={cn('size-1.5 rounded-full', STATUS_META[s].dot)}></span>
								{STATUS_META[s].label}
								{#if STATUS_META[s].gated}<Lock class="ml-auto size-3 text-muted-foreground" />{/if}
							</button>
						{/each}
					</Popover.Content>
				</Popover.Root>
			</div>
		</div>

		<div class="flex items-center gap-1.5 text-[11px] text-muted-foreground">
			<Users class="size-3 shrink-0" />
			<span class="truncate">{audienceStore.get(m.audienceId)?.name}</span>
			<span class="shrink-0 font-medium text-foreground/80 tabular-nums">{audienceStore.size(m.audienceId)}</span>
			<ChannelGlyphs {channels} class="ml-auto" />
		</div>

		<div class={cn('flex items-center gap-1.5 text-[11px]', risk.atRisk ? 'font-medium text-red-700' : 'text-muted-foreground')}>
			{#if risk.atRisk}<AlertTriangle class="size-3 shrink-0" />{:else}<CalendarClock class="size-3 shrink-0" />{/if}
			<span class="truncate tabular-nums">{when ? formatDateTime(when) : 'Unscheduled'}</span>
			{#if warnCount}<span class="ml-auto shrink-0 rounded bg-amber-50 px-1 text-[10px] font-medium text-amber-800">{warnCount} warning{warnCount > 1 ? 's' : ''}</span>{/if}
		</div>
		{#if risk.atRisk}<div class="text-[10px] leading-snug text-red-700">{risk.reason}</div>{/if}

		<div class="flex flex-wrap items-center gap-1">
			<TierBadge tier={tier.tier} compact />
			{#if m.sender.type === 'leader_via_app'}
				<span class="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground"><UserCheck class="size-3" />{getEmployee(m.sender.leaderId)?.firstName}</span>
			{/if}
			{#each tags.slice(0, 3) as t (t)}<TagChip tag={t} />{/each}
			{#if tags.length > 3}<span class="text-[10px] text-muted-foreground">+{tags.length - 3}</span>{/if}
		</div>
	</div>
</div>
