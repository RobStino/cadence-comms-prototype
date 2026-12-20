<script lang="ts">
	import ChevronDown from 'lucide-svelte/icons/chevron-down';
	import Network from 'lucide-svelte/icons/network';
	import Search from 'lucide-svelte/icons/search';
	import * as Popover from '$lib/components/ui/popover';
	import { Avatar } from '$lib/components/ui/avatar';
	import { getEmployee } from '$lib/data/employees';
	import { MANAGERS, MANAGER_ORG_SIZE } from './shared';
	import { cn } from '$lib/utils';

	let { value, onchange }: { value: string | null; onchange: (id: string) => void } = $props();

	let open = $state(false);
	let q = $state('');
	const current = $derived(getEmployee(value));
	const filtered = $derived.by(() => {
		const s = q.trim().toLowerCase();
		const list = s
			? MANAGERS.filter(({ employee: e }) => `${e.name} ${e.title} ${e.department} ${e.team}`.toLowerCase().includes(s))
			: MANAGERS;
		return list.slice(0, 60);
	});
</script>

<Popover.Root bind:open>
	<Popover.Trigger
		class="flex h-8 max-w-full min-w-[200px] items-center gap-1.5 rounded-md border border-input bg-background px-2 text-left text-[13px] shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30"
	>
		<Network class="size-3.5 shrink-0 text-muted-foreground" />
		<span class="min-w-0 flex-1 truncate">
			{#if current}
				Everyone under <span class="font-medium">{current.name}</span>
			{:else}
				<span class="text-muted-foreground">Pick a manager…</span>
			{/if}
		</span>
		{#if current}
			<span class="shrink-0 text-[11px] text-muted-foreground tabular-nums">{MANAGER_ORG_SIZE.get(current.id) ?? 0}</span>
		{/if}
		<ChevronDown class="size-3.5 shrink-0 text-muted-foreground" />
	</Popover.Trigger>
	<Popover.Content class="w-80 p-0">
		<div class="flex items-center gap-1.5 border-b px-2.5">
			<Search class="size-3.5 text-muted-foreground" />
			<input
				bind:value={q}
				placeholder="Search managers, VPs, directors…"
				class="h-9 w-full bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/70"
			/>
		</div>
		<div class="max-h-72 overflow-y-auto p-1 scrollbar-thin">
			{#each filtered as { employee: e, orgSize } (e.id)}
				<button
					type="button"
					class={cn(
						'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-accent focus-visible:bg-accent focus-visible:outline-none',
						e.id === value && 'bg-accent'
					)}
					onclick={() => {
						onchange(e.id);
						open = false;
					}}
				>
					<Avatar name={e.name} size="sm" />
					<span class="min-w-0 flex-1">
						<span class="block truncate text-[13px] font-medium">{e.name}</span>
						<span class="block truncate text-[11px] text-muted-foreground">{e.title} · {e.department}</span>
					</span>
					<span class="shrink-0 text-[11px] text-muted-foreground tabular-nums">{orgSize} people</span>
				</button>
			{:else}
				<div class="px-2 py-3 text-center text-xs text-muted-foreground">No managers match</div>
			{/each}
		</div>
	</Popover.Content>
</Popover.Root>
