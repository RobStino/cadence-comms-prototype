<script lang="ts">
	import { base } from '$app/paths';
	import AlertTriangle from 'lucide-svelte/icons/triangle-alert';
	import Repeat from 'lucide-svelte/icons/repeat';
	import type { Message } from '$lib/types';
	import { formatDateTime } from '$lib/data/dates';
	import StatusPill from '$lib/components/common/status-pill.svelte';

	let {
		name,
		items,
		dirty,
		savedSize,
		draftSize
	}: {
		name: string;
		items: { message: Message; next: string | null; via: string | null }[];
		dirty: boolean;
		savedSize: number;
		draftSize: number;
	} = $props();

	let showAll = $state(false);
	const shown = $derived(showAll ? items : items.slice(0, 4));
</script>

{#if items.length}
	<div class="rounded-lg border border-amber-300 bg-amber-50 p-3" role="alert">
		<div class="flex items-start gap-2.5">
			<AlertTriangle class="mt-0.5 size-4 shrink-0 text-amber-600" />
			<div class="min-w-0 flex-1">
				<div class="text-[13px] font-semibold text-amber-950">
					“{name}” is used by {items.length} upcoming {items.length === 1 ? 'message' : 'messages'}
				</div>
				<p class="mt-0.5 text-xs text-amber-900/85">
					Audiences are live. Editing these rules changes who receives every message below — including ones already approved or scheduled.
					{#if dirty && draftSize !== savedSize}
						<span class="font-semibold">Your unsaved edits change recipients from {savedSize} to {draftSize}.</span>
					{/if}
				</p>
				<ul class="mt-2 divide-y divide-amber-200/70 overflow-hidden rounded-md border border-amber-200 bg-white/70">
					{#each shown as { message: m, next, via } (m.id)}
						<li>
							<a
								href={`${base}/composer?id=${m.id}`}
								class="flex flex-wrap items-center gap-x-2 gap-y-0.5 px-2.5 py-1.5 text-xs hover:bg-white"
							>
								<span class="min-w-0 flex-1 truncate font-medium">
									{#if m.recurrence}<Repeat class="mr-1 inline size-3 text-muted-foreground" />{/if}{m.title}
								</span>
								{#if via}<span class="text-[11px] text-amber-800">via {via}</span>{/if}
								<span class="text-muted-foreground tabular-nums">{next ? formatDateTime(next) : '—'}</span>
								<StatusPill status={m.status} />
							</a>
						</li>
					{/each}
				</ul>
				{#if items.length > 4}
					<button type="button" class="mt-1.5 text-[11px] font-medium text-amber-900 hover:underline" onclick={() => (showAll = !showAll)}>
						{showAll ? 'Show fewer' : `Show all ${items.length}`}
					</button>
				{/if}
			</div>
		</div>
	</div>
{/if}
