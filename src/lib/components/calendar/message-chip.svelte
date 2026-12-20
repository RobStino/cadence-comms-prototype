<script lang="ts">
	import Repeat from 'lucide-svelte/icons/repeat';
	import AlertTriangle from 'lucide-svelte/icons/triangle-alert';
	import UserCheck from 'lucide-svelte/icons/user-check';
	import type { CalendarEntry, ChannelKey } from '$lib/types';
	import TierBadge from '$lib/components/common/tier-badge.svelte';
	import ChannelGlyphs from './channel-glyphs.svelte';
	import TagChip from './tag-chip.svelte';
	import { comms } from '$lib/stores/comms.svelte';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { STATUS_META } from '$lib/data/meta';
	import { formatTime } from '$lib/data/dates';
	import { isProtectedTag } from '$lib/data/comms-logic';
	import { getEmployee } from '$lib/data/employees';
	import { planner } from './planner.svelte';
	import { cn } from '$lib/utils';

	let { entry, variant = 'month' }: { entry: CalendarEntry; variant?: 'month' | 'week' | 'day' } = $props();

	const m = $derived(comms.get(entry.messageId)!);
	const status = $derived(comms.entryStatus(m, entry));
	const tier = $derived(planner.tier(m.id));
	const risk = $derived(planner.risk(m.id));
	const hl = $derived(planner.highlight(m.id));
	const draggable = $derived(planner.canDrag(m) && status !== 'sent');
	const protectedTag = $derived(m.tags.find(isProtectedTag));
	const channels = $derived((['slack', 'teams', 'email'] as ChannelKey[]).filter((c) => m.channelPlan[c]));
	const selected = $derived(planner.selection?.kind === 'message' && planner.selection.id === m.id);

	function open() {
		planner.selection = { kind: 'message', id: m.id, date: entry.date };
	}

	function ondragstart(e: DragEvent) {
		if (!draggable) return e.preventDefault();
		planner.dragging = { kind: 'message', id: m.id, fromDate: entry.date };
		e.dataTransfer?.setData('text/plain', m.id);
		if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
	}
</script>

<div
	role="button"
	tabindex="0"
	onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), (e.currentTarget as HTMLElement).click())}
	{draggable}
	{ondragstart}
	ondragend={() => (planner.dragging = null)}
	onclick={(e) => {
		e.stopPropagation();
		open();
	}}
	class={cn(
		'group/chip relative flex w-full min-w-0 items-start gap-1.5 rounded-md border bg-background text-left shadow-xs transition-[opacity,box-shadow,border-color] outline-none hover:border-foreground/20 focus-visible:ring-[3px] focus-visible:ring-ring/40',
		variant === 'month' ? 'px-1.5 py-1' : 'px-2 py-1.5',
		draggable && 'cursor-grab active:cursor-grabbing',
		status === 'cancelled' && 'opacity-60',
		hl === true && 'border-brand/50 ring-2 ring-brand/15',
		hl === false && 'opacity-30 saturate-0 hover:opacity-70',
		selected && 'border-foreground/40 ring-2 ring-foreground/10',
		planner.dragging?.kind === 'message' && planner.dragging.id === m.id && 'opacity-40'
	)}
	aria-label={`${m.title}, ${STATUS_META[status].label}, ${formatTime(entry.time)}`}
>
	<span class={cn('absolute inset-y-1 left-0 w-0.5 rounded-full', STATUS_META[status].dot)} aria-hidden="true"></span>
	<div class="min-w-0 flex-1 pl-0.5">
		<div class="flex items-center gap-1">
			<span class="shrink-0 text-[10px] text-muted-foreground tabular-nums">{formatTime(entry.time)}</span>
			{#if m.recurrence}<Repeat class="size-3 shrink-0 text-muted-foreground" aria-label="Recurring" />{/if}
			{#if risk.atRisk && status !== 'sent'}
				<AlertTriangle class="size-3 shrink-0 text-red-600" aria-label={`At risk: ${risk.reason}`} />
			{/if}
			{#if protectedTag}<span class="size-1.5 shrink-0 rounded-full bg-orange-500" title={`Protected: ${protectedTag}`}></span>{/if}
			{#if variant !== 'month'}
				<span class="ml-auto"><TierBadge tier={tier.tier} compact /></span>
			{/if}
		</div>
		<div class={cn('truncate font-medium', variant === 'month' ? 'text-[11px] leading-4' : 'text-xs', status === 'cancelled' && 'line-through')}>
			{m.title}
		</div>
		{#if variant !== 'month'}
			<div class="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
				<ChannelGlyphs {channels} />
				<span class="truncate">{audienceStore.get(m.audienceId)?.name} · {audienceStore.size(m.audienceId)}</span>
			</div>
		{/if}
		{#if variant === 'day'}
			<div class="mt-1.5 flex flex-wrap items-center gap-1">
				<span class={cn('inline-flex items-center gap-1 rounded-md border px-1.5 py-px text-[10px] font-medium', STATUS_META[status].pill)}>
					<span class={cn('size-1.5 rounded-full', STATUS_META[status].dot)}></span>{STATUS_META[status].label}
				</span>
				{#if m.sender.type === 'leader_via_app'}
					<span class="inline-flex items-center gap-1 text-[10px] text-muted-foreground"><UserCheck class="size-3" />{getEmployee(m.sender.leaderId)?.name}</span>
				{/if}
				{#each m.tags as t (t)}<TagChip tag={t} />{/each}
			</div>
			{#if risk.atRisk && status !== 'sent'}
				<div class="mt-1 text-[10px] font-medium text-red-700">{risk.reason}</div>
			{/if}
		{/if}
	</div>
</div>
