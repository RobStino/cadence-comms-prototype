<script lang="ts">
	import ChevronDown from 'lucide-svelte/icons/chevron-down';
	import Check from 'lucide-svelte/icons/check';
	import Search from 'lucide-svelte/icons/search';
	import * as Popover from '$lib/components/ui/popover';
	import { cn } from '$lib/utils';

	let {
		options,
		value,
		onchange,
		placeholder = 'Choose values…'
	}: {
		options: { value: string; label: string }[];
		value: string[];
		onchange: (next: string[]) => void;
		placeholder?: string;
	} = $props();

	let open = $state(false);
	let q = $state('');
	const filtered = $derived(options.filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase())));
	const labelOf = (v: string) => options.find((o) => o.value === v)?.label ?? v;

	function toggle(v: string) {
		onchange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
	}
</script>

<Popover.Root bind:open>
	<Popover.Trigger
		class={cn(
			'flex h-8 max-w-full min-w-[160px] items-center gap-1 rounded-md border border-input bg-background px-1.5 text-left text-[13px] shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30',
			!value.length && 'text-muted-foreground'
		)}
	>
		<span class="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
			{#if !value.length}
				<span class="px-1">{placeholder}</span>
			{:else}
				{#each value.slice(0, 2) as v (v)}
					<span class="truncate rounded border bg-muted px-1.5 py-px text-[11px] font-medium text-foreground">{labelOf(v)}</span>
				{/each}
				{#if value.length > 2}
					<span class="shrink-0 rounded bg-muted px-1.5 py-px text-[11px] font-medium text-muted-foreground">+{value.length - 2}</span>
				{/if}
			{/if}
		</span>
		<ChevronDown class="size-3.5 shrink-0 text-muted-foreground" />
	</Popover.Trigger>
	<Popover.Content class="w-64 p-0">
		<div class="flex items-center gap-1.5 border-b px-2.5">
			<Search class="size-3.5 text-muted-foreground" />
			<input
				bind:value={q}
				placeholder="Search…"
				class="h-9 w-full bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/70"
			/>
		</div>
		<div class="max-h-64 overflow-y-auto p-1 scrollbar-thin" role="listbox" aria-multiselectable="true">
			{#each filtered as o (o.value)}
				{const on = $derived(value.includes(o.value))}
				<button
					type="button"
					role="option"
					aria-selected={on}
					class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
					onclick={() => toggle(o.value)}
				>
					<span
						class={cn(
							'flex size-4 shrink-0 items-center justify-center rounded-[4px] border',
							on ? 'border-primary bg-primary text-primary-foreground' : 'border-input'
						)}
					>
						{#if on}<Check class="size-3" strokeWidth={3} />{/if}
					</span>
					<span class="truncate">{o.label}</span>
				</button>
			{:else}
				<div class="px-2 py-3 text-center text-xs text-muted-foreground">No matches</div>
			{/each}
		</div>
		{#if value.length}
			<div class="flex items-center justify-between border-t px-2.5 py-1.5 text-[11px] text-muted-foreground">
				<span>{value.length} selected</span>
				<button type="button" class="font-medium hover:text-foreground" onclick={() => onchange([])}>Clear</button>
			</div>
		{/if}
	</Popover.Content>
</Popover.Root>
