<script lang="ts">
	import ChevronsUpDown from 'lucide-svelte/icons/chevrons-up-down';
	import Plus from 'lucide-svelte/icons/plus';
	import Search from 'lucide-svelte/icons/search';
	import Check from 'lucide-svelte/icons/check';
	import * as Popover from '$lib/components/ui/popover';
	import StatusPill from '$lib/components/common/status-pill.svelte';
	import { comms } from '$lib/stores/comms.svelte';
	import { STATUS_ORDER, STATUS_META } from '$lib/data/meta';
	import { formatDateTime } from '$lib/data/dates';
	import { cn } from '$lib/utils';
	import { composer } from './composer.svelte';

	let { onopen, onnew }: { onopen: (id: string) => void; onnew: () => void } = $props();

	let open = $state(false);
	let query = $state('');

	const groups = $derived.by(() => {
		const q = query.trim().toLowerCase();
		const list = comms.messages.filter((m) => !q || `${m.title} ${m.subject} ${m.tags.join(' ')}`.toLowerCase().includes(q));
		return STATUS_ORDER.map((s) => ({
			status: s,
			items: list.filter((m) => m.status === s).sort((a, b) => (a.scheduledAt ?? '9').localeCompare(b.scheduledAt ?? '9'))
		})).filter((g) => g.items.length);
	});

	function pick(id: string) {
		open = false;
		query = '';
		onopen(id);
	}
</script>

<Popover.Root bind:open>
	<Popover.Trigger
		class="group inline-flex h-8 max-w-full min-w-0 items-center gap-1.5 rounded-md border bg-background px-2.5 text-[13px] font-medium shadow-xs outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/40"
		aria-label="Switch message"
	>
		<span class="truncate">{composer.draft?.title || 'Untitled message'}</span>
		{#if composer.isNew}<span class="shrink-0 rounded bg-brand/10 px-1 text-[10px] font-semibold text-brand">NEW</span>{/if}
		<ChevronsUpDown class="size-3.5 shrink-0 text-muted-foreground" />
	</Popover.Trigger>
	<Popover.Content class="w-[min(400px,calc(100vw-1.5rem))] p-0" align="start">
		<div class="flex items-center gap-2 border-b px-2.5">
			<Search class="size-3.5 text-muted-foreground" />
			<input
				bind:value={query}
				class="h-9 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/70"
				placeholder="Search {comms.messages.length} messages…"
				aria-label="Search messages"
			/>
		</div>
		<button
			type="button"
			class="flex w-full items-center gap-2 border-b px-3 py-2 text-left text-[13px] font-medium hover:bg-accent"
			onclick={() => {
				open = false;
				onnew();
			}}
		>
			<span class="inline-flex size-5 items-center justify-center rounded bg-primary text-primary-foreground"><Plus class="size-3.5" /></span>
			New message
			<span class="ml-auto text-[11px] text-muted-foreground">from a format preset</span>
		</button>
		<div class="max-h-[min(420px,60dvh)] overflow-y-auto py-1 scrollbar-thin">
			{#each groups as g (g.status)}
				<div class="flex items-center gap-1.5 px-3 pt-2 pb-1 text-[11px] font-medium text-muted-foreground">
					<span class={cn('size-1.5 rounded-full', STATUS_META[g.status].dot)}></span>
					{STATUS_META[g.status].label}
					<span class="tabular-nums opacity-70">{g.items.length}</span>
				</div>
				{#each g.items as m (m.id)}
					<button
						type="button"
						class={cn('flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-accent', m.id === composer.draft?.id && 'bg-accent/60')}
						onclick={() => pick(m.id)}
					>
						<span class="min-w-0 flex-1">
							<span class="block truncate text-[13px]">{m.title}</span>
							<span class="block truncate text-[11px] text-muted-foreground">{m.scheduledAt ? formatDateTime(m.scheduledAt) : 'Unscheduled'}{m.recurrence ? ' · recurring' : ''}</span>
						</span>
						{#if m.id === composer.draft?.id}<Check class="size-3.5 shrink-0" />{:else}<StatusPill status={m.status} class="shrink-0" />{/if}
					</button>
				{/each}
			{:else}
				<div class="px-3 py-6 text-center text-xs text-muted-foreground">No messages match “{query}”</div>
			{/each}
		</div>
	</Popover.Content>
</Popover.Root>
