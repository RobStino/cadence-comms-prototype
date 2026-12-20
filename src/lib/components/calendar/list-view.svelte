<script lang="ts">
	import ArrowUp from 'lucide-svelte/icons/arrow-up';
	import ArrowDown from 'lucide-svelte/icons/arrow-down';
	import ArrowUpDown from 'lucide-svelte/icons/arrow-up-down';
	import AlertTriangle from 'lucide-svelte/icons/triangle-alert';
	import PartyPopper from 'lucide-svelte/icons/party-popper';
	import Repeat from 'lucide-svelte/icons/repeat';
	import Tag from 'lucide-svelte/icons/tag';
	import Send from 'lucide-svelte/icons/send';
	import CalendarPlus from 'lucide-svelte/icons/calendar-plus';
	import Ban from 'lucide-svelte/icons/ban';
	import X from 'lucide-svelte/icons/x';
	import UserCheck from 'lucide-svelte/icons/user-check';
	import Building from 'lucide-svelte/icons/building-2';
	import type { ChannelKey, Message } from '$lib/types';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import { Button } from '$lib/components/ui/button';
	import * as Popover from '$lib/components/ui/popover';
	import StatusPill from '$lib/components/common/status-pill.svelte';
	import TierBadge from '$lib/components/common/tier-badge.svelte';
	import ChannelGlyphs from './channel-glyphs.svelte';
	import TagChip from './tag-chip.svelte';
	import { comms } from '$lib/stores/comms.svelte';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { ui } from '$lib/stores/ui.svelte';
	import { getEmployee } from '$lib/data/employees';
	import { addDays, dayOf, formatDateTime } from '$lib/data/dates';
	import { isProtectedTag, nextOccurrence } from '$lib/data/comms-logic';
	import { STATUS_ORDER } from '$lib/data/meta';
	import { SUGGESTED_TAGS } from '$lib/data/messages';
	import { planner } from './planner.svelte';
	import { cn } from '$lib/utils';

	type SortKey = 'title' | 'audience' | 'sender' | 'owner' | 'when' | 'tier' | 'status';
	let sortKey = $state<SortKey>('when');
	let sortDir = $state<1 | -1>(1);
	let selected = $state<string[]>([]);

	const whenOf = (m: Message) => (m.status === 'sent' ? m.scheduledAt : nextOccurrence(m)) ?? '';
	const senderName = (m: Message) => (m.sender.type === 'leader_via_app' ? (getEmployee(m.sender.leaderId)?.name ?? '') : m.sender.organizationName);

	const rows = $derived.by(() => {
		const key: Record<SortKey, (m: Message) => string | number> = {
			title: (m) => m.title.toLowerCase(),
			audience: (m) => audienceStore.size(m.audienceId),
			sender: senderName,
			owner: (m) => getEmployee(m.ownerId)?.name ?? '',
			when: (m) => whenOf(m) || '9999',
			tier: (m) => planner.tier(m.id).tier,
			status: (m) => STATUS_ORDER.indexOf(m.status)
		};
		const k = key[sortKey];
		return [...comms.filteredMessages].sort((a, b) => {
			const x = k(a);
			const y = k(b);
			return (x < y ? -1 : x > y ? 1 : 0) * sortDir;
		});
	});

	// Drop selections that are filtered out.
	const visibleSelected = $derived(selected.filter((id) => rows.some((r) => r.id === id)));
	const allChecked = $derived(rows.length > 0 && visibleSelected.length === rows.length);
	const someChecked = $derived(visibleSelected.length > 0 && !allChecked);

	function sortBy(k: SortKey) {
		if (sortKey === k) sortDir = sortDir === 1 ? -1 : 1;
		else {
			sortKey = k;
			sortDir = k === 'audience' || k === 'tier' ? -1 : 1;
		}
	}

	function toggle(id: string, on: boolean) {
		selected = on ? [...new Set([...selected, id])] : selected.filter((x) => x !== id);
	}

	// ── bulk actions ────────────────────────────────────────────────────────
	let tagOpen = $state(false);
	let tagQuery = $state('');
	const tagSuggestions = $derived(
		[...new Set([...SUGGESTED_TAGS, ...comms.allTags])].filter((t) => t.toLowerCase().includes(tagQuery.trim().toLowerCase())).slice(0, 8)
	);

	function addTag(raw: string) {
		const tag = raw.trim();
		if (!tag) return;
		let n = 0;
		for (const id of visibleSelected) {
			const m = comms.get(id);
			if (m && !m.tags.includes(tag)) {
				comms.update(id, { tags: [...m.tags, tag] });
				n++;
			}
		}
		tagOpen = false;
		tagQuery = '';
		ui.toast({
			title: `Tagged ${n} message${n === 1 ? '' : 's'} #${tag}`,
			description: isProtectedTag(tag) ? 'Protected tag — these now require Tier 4 dual control.' : undefined,
			tone: isProtectedTag(tag) ? 'warning' : 'success'
		});
	}

	function moveToReview() {
		const ids = visibleSelected.filter((id) => comms.get(id)?.status === 'draft');
		ids.forEach((id) => comms.setStatus(id, 'in_review'));
		const skipped = visibleSelected.length - ids.length;
		ui.toast({
			title: `${ids.length} moved to In review`,
			description: skipped ? `${skipped} skipped — only drafts can be sent for review.` : undefined,
			tone: ids.length ? 'success' : 'warning',
			action: ids.length ? { label: 'Undo', onClick: () => ids.forEach((id) => comms.setStatus(id, 'draft')) } : undefined
		});
	}

	function rescheduleOneDay() {
		let moved = 0;
		const warnings: string[] = [];
		for (const id of visibleSelected) {
			const m = comms.get(id);
			const at = m && whenOf(m);
			if (!m || !at) continue;
			const w = planner.moveMessage(id, dayOf(at), addDays(dayOf(at), 1), undefined, { silent: true });
			if (w) {
				moved++;
				warnings.push(...w.map((x) => `${m.title}: ${x}`));
			}
		}
		const skipped = visibleSelected.length - moved;
		ui.toast({
			title: `Rescheduled ${moved} message${moved === 1 ? '' : 's'} by +1 day`,
			description: [warnings.length ? `${warnings.length} new warning${warnings.length > 1 ? 's' : ''}: ${warnings.slice(0, 3).join(' · ')}${warnings.length > 3 ? ' …' : ''}` : 'No new conflicts.', skipped ? `${skipped} sent/cancelled skipped.` : ''].filter(Boolean).join(' '),
			tone: warnings.length ? 'warning' : 'success',
			duration: 7000
		});
	}

	function cancelSelected() {
		const ids = visibleSelected.filter((id) => !['sent', 'cancelled'].includes(comms.get(id)?.status ?? ''));
		const prev = new Map(ids.map((id) => [id, comms.get(id)!.status]));
		ids.forEach((id) => comms.setStatus(id, 'cancelled'));
		selected = [];
		ui.toast({
			title: `Cancelled ${ids.length} message${ids.length === 1 ? '' : 's'}`,
			action: { label: 'Undo', onClick: () => prev.forEach((s, id) => comms.setStatus(id, s)) }
		});
	}

	const COLS: { key: SortKey | null; label: string; class?: string }[] = [
		{ key: 'title', label: 'Title & tags', class: 'min-w-[260px]' },
		{ key: 'audience', label: 'Audience' },
		{ key: null, label: 'Channels' },
		{ key: 'sender', label: 'Sender' },
		{ key: 'owner', label: 'Owner' },
		{ key: 'when', label: 'Send time' },
		{ key: 'tier', label: 'Tier' },
		{ key: 'status', label: 'Status' }
	];
</script>

<div class="overflow-hidden rounded-lg border bg-background">
	<div class="overflow-x-auto scrollbar-thin">
		<table class="w-full min-w-[1080px] text-[13px]">
			<thead class="border-b bg-surface text-left text-[11px] text-muted-foreground">
				<tr>
					<th class="w-10 py-2 pl-3">
						<Checkbox
							checked={allChecked}
							indeterminate={someChecked}
							onCheckedChange={(v) => (selected = v ? rows.map((r) => r.id) : [])}
							aria-label="Select all"
						/>
					</th>
					{#each COLS as c (c.label)}
						<th class={cn('px-2 py-2 font-medium whitespace-nowrap', c.class)} aria-sort={c.key && sortKey === c.key ? (sortDir === 1 ? 'ascending' : 'descending') : undefined}>
							{#if c.key}
								{const k = $derived(c.key)}
								<button type="button" class="inline-flex items-center gap-1 rounded hover:text-foreground" onclick={() => sortBy(k)}>
									{c.label}
									{#if sortKey === k}
										{#if sortDir === 1}<ArrowUp class="size-3" />{:else}<ArrowDown class="size-3" />{/if}
									{:else}<ArrowUpDown class="size-3 opacity-40" />{/if}
								</button>
							{:else}{c.label}{/if}
						</th>
					{/each}
				</tr>
			</thead>
			<tbody class="divide-y">
				{#each rows as m (m.id)}
					{const on = $derived(visibleSelected.includes(m.id))}
					{const when = $derived(whenOf(m))}
					{const risk = $derived(planner.risk(m.id))}
					{const holiday = $derived((planner.scheduleWarnings.get(m.id) ?? []).find((w) => w.kind === 'holiday' || w.kind === 'weekend'))}
					{const hl = $derived(planner.highlight(m.id))}
					{const channels = $derived((['slack', 'teams', 'email'] as ChannelKey[]).filter((c) => m.channelPlan[c]))}
					<tr
						class={cn(
							'cursor-pointer transition-colors hover:bg-surface',
							on && 'bg-brand/[0.04] hover:bg-brand/[0.06]',
							hl === false && 'opacity-40',
							planner.selection?.kind === 'message' && planner.selection.id === m.id && 'bg-accent'
						)}
						onclick={() => (planner.selection = { kind: 'message', id: m.id })}
					>
						<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
						<td class="py-2 pl-3" onclick={(e) => e.stopPropagation()}>
							<Checkbox checked={on} onCheckedChange={(v) => toggle(m.id, v)} aria-label={`Select ${m.title}`} />
						</td>
						<td class="px-2 py-2">
							<button type="button" class="text-left font-medium hover:underline" onclick={(e) => { e.stopPropagation(); planner.selection = { kind: 'message', id: m.id }; }}>
								{#if m.recurrence}<Repeat class="mr-1 inline size-3 -translate-y-px text-muted-foreground" />{/if}{m.title}
							</button>
							{#if m.tags.length}
								<div class="mt-1 flex flex-wrap gap-1">{#each m.tags as t (t)}<TagChip tag={t} />{/each}</div>
							{/if}
						</td>
						<td class="px-2 py-2 text-xs">
							<div class="max-w-40 truncate">{audienceStore.get(m.audienceId)?.name}</div>
							<div class="text-[11px] text-muted-foreground tabular-nums">{audienceStore.size(m.audienceId)} people{hl ? ' · in overlay' : ''}</div>
						</td>
						<td class="px-2 py-2"><ChannelGlyphs {channels} /></td>
						<td class="px-2 py-2 text-xs whitespace-nowrap">
							<span class="inline-flex items-center gap-1">
								{#if m.sender.type === 'leader_via_app'}<UserCheck class="size-3 text-muted-foreground" />{:else}<Building class="size-3 text-muted-foreground" />{/if}
								{senderName(m)}
							</span>
						</td>
						<td class="px-2 py-2 text-xs whitespace-nowrap">{getEmployee(m.ownerId)?.name}</td>
						<td class="px-2 py-2 text-xs whitespace-nowrap tabular-nums">
							<span class={cn('inline-flex items-center gap-1', risk.atRisk && 'font-medium text-red-700')}>
								{when ? formatDateTime(when) : '—'}
								{#if risk.atRisk}<span title={risk.reason}><AlertTriangle class="size-3 text-red-600" /></span>{/if}
								{#if holiday}<span title={holiday.text}><PartyPopper class="size-3 text-rose-600" /></span>{/if}
							</span>
						</td>
						<td class="px-2 py-2"><TierBadge tier={planner.tier(m.id).tier} compact /></td>
						<td class="px-2 py-2"><StatusPill status={m.status} /></td>
					</tr>
				{:else}
					<tr>
						<td colspan="9" class="px-4 py-12 text-center text-xs text-muted-foreground">
							No messages match these filters.
							<button type="button" class="font-medium text-foreground hover:underline" onclick={() => comms.resetFilters()}>Clear filters</button>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<div class="border-t bg-surface px-3 py-1.5 text-[11px] text-muted-foreground tabular-nums">{rows.length} messages</div>
</div>

{#if visibleSelected.length}
	<div class="sticky bottom-3 z-20 mt-3 flex justify-center">
		<div class="flex max-w-full flex-wrap items-center gap-1 rounded-xl border bg-background p-1.5 shadow-lg">
			<span class="px-2 text-xs font-medium tabular-nums">{visibleSelected.length} selected</span>
			<span class="h-4 w-px bg-border"></span>
			<Popover.Root bind:open={tagOpen}>
				<Popover.Trigger class="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium hover:bg-accent">
					<Tag class="size-3.5" /> Add tag
				</Popover.Trigger>
				<Popover.Content class="w-56 p-1" side="top">
					<form onsubmit={(e) => { e.preventDefault(); addTag(tagQuery); }}>
						<input bind:value={tagQuery} placeholder="Type a tag…" class="mb-1 h-7 w-full rounded-md bg-muted px-2 text-xs outline-none" aria-label="Tag" />
					</form>
					{#each tagSuggestions as t (t)}
						<button type="button" class="flex w-full items-center rounded-md px-2 py-1 text-left hover:bg-accent" onclick={() => addTag(t)}><TagChip tag={t} /></button>
					{/each}
					{#if tagQuery.trim() && !tagSuggestions.includes(tagQuery.trim())}
						<button type="button" class="w-full rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent" onclick={() => addTag(tagQuery)}>Create “{tagQuery.trim()}”</button>
					{/if}
				</Popover.Content>
			</Popover.Root>
			<Button variant="ghost" size="sm" onclick={moveToReview}><Send /> Move to In review</Button>
			<Button variant="ghost" size="sm" onclick={rescheduleOneDay}><CalendarPlus /> Reschedule +1 day</Button>
			<Button variant="ghost" size="sm" class="text-red-700 hover:bg-red-50 hover:text-red-800" onclick={cancelSelected}><Ban /> Cancel selected</Button>
			<Button variant="ghost" size="icon-sm" onclick={() => (selected = [])} aria-label="Clear selection"><X /></Button>
		</div>
	</div>
{/if}
