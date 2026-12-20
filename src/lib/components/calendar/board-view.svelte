<script lang="ts">
	import Lock from 'lucide-svelte/icons/lock';
	import type { MessageStatus } from '$lib/types';
	import { comms } from '$lib/stores/comms.svelte';
	import { BOARD_COLUMNS, STATUS_META } from '$lib/data/meta';
	import { nextOccurrence } from '$lib/data/comms-logic';
	import BoardCard from './board-card.svelte';
	import { planner } from './planner.svelte';
	import { cn } from '$lib/utils';

	const columns = $derived.by(() => {
		const map = new Map<MessageStatus, typeof comms.messages>(BOARD_COLUMNS.map((s) => [s, []]));
		for (const m of comms.filteredMessages) map.get(m.status)?.push(m);
		for (const [s, list] of map) {
			list.sort((a, b) => {
				const ka = (s === 'sent' ? a.scheduledAt : nextOccurrence(a)) ?? '9999';
				const kb = (s === 'sent' ? b.scheduledAt : nextOccurrence(b)) ?? '9999';
				return s === 'sent' ? kb.localeCompare(ka) : ka.localeCompare(kb);
			});
		}
		return map;
	});
	const cancelled = $derived(comms.filteredMessages.filter((m) => m.status === 'cancelled'));

	let dragId = $state<string | null>(null);
	let over = $state<MessageStatus | null>(null);
	const dragFrom = $derived(dragId ? comms.get(dragId)?.status : null);

	function drop(s: MessageStatus) {
		const id = dragId;
		dragId = null;
		over = null;
		if (id) planner.requestStatus(id, s);
	}
</script>

<div class="-mx-4 overflow-x-auto px-4 pb-2 scrollbar-thin md:-mx-6 md:px-6">
	<div class="grid min-w-[1040px] grid-cols-5 gap-3">
		{#each BOARD_COLUMNS as s (s)}
			{const list = $derived(columns.get(s) ?? [])}
			{const gated = $derived(STATUS_META[s].gated)}
			{const isTarget = $derived(dragId !== null && dragFrom !== s)}
			<section
				aria-label={`${STATUS_META[s].label} column`}
				class={cn(
					'flex min-h-[60dvh] min-w-0 flex-col rounded-xl border bg-surface transition-colors',
					isTarget && 'border-dashed',
					over === s && (gated ? 'border-amber-400 bg-amber-50/50' : 'border-brand/50 bg-brand/5')
				)}
				ondragover={(e) => {
					if (!dragId) return;
					e.preventDefault();
					over = s;
				}}
				ondragleave={(e) => {
					if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) over = null;
				}}
				ondrop={(e) => {
					e.preventDefault();
					drop(s);
				}}
			>
				<header class="flex items-center gap-2 px-3 pt-2.5 pb-2">
					<span class={cn('size-2 rounded-full', STATUS_META[s].dot)}></span>
					<h3 class="text-xs font-semibold">{STATUS_META[s].label}</h3>
					<span class="rounded bg-background px-1.5 text-[11px] font-medium text-muted-foreground tabular-nums ring-1 ring-border">{list.length}</span>
					{#if gated}
						<span class="ml-auto inline-flex items-center gap-1 text-[10px] text-muted-foreground" title="Moving a card here opens the approval / confirmation flow">
							<Lock class="size-3" /> Gated
						</span>
					{/if}
				</header>
				{#if over === s && gated && dragFrom !== s}
					<div class="mx-2 mb-2 rounded-md border border-amber-300 bg-amber-50 px-2 py-1.5 text-[11px] text-amber-900">
						Drop to open the {s === 'sent' ? 'send' : s === 'scheduled' ? 'schedule' : 'approval'} confirmation
					</div>
				{/if}
				<div class="flex flex-1 flex-col gap-2 px-2 pb-2">
					{#each list as m (m.id)}
						<BoardCard
							{m}
							dragging={dragId === m.id}
							ondragstart={(e) => {
								dragId = m.id;
								e.dataTransfer?.setData('text/plain', m.id);
								if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
							}}
							ondragend={() => {
								dragId = null;
								over = null;
							}}
						/>
					{:else}
						<div class="flex flex-1 items-center justify-center rounded-lg border border-dashed px-3 py-8 text-center text-[11px] text-muted-foreground">
							No {STATUS_META[s].label.toLowerCase()} messages
						</div>
					{/each}
				</div>
			</section>
		{/each}
	</div>
</div>

{#if cancelled.length}
	<p class="mt-2 text-[11px] text-muted-foreground">
		{cancelled.length} cancelled message{cancelled.length > 1 ? 's' : ''} hidden from the board —
		<button type="button" class="font-medium underline-offset-2 hover:underline" onclick={() => (planner.view = 'list')}>see List view</button>
	</p>
{/if}
