<script lang="ts" generics="T extends string">
	import type { Snippet } from 'svelte';
	import ChevronDown from 'lucide-svelte/icons/chevron-down';
	import Check from 'lucide-svelte/icons/check';
	import * as Popover from '$lib/components/ui/popover';
	import { cn } from '$lib/utils';
	import type { FilterOption } from './ui';

	let {
		label,
		options,
		selected = $bindable([]),
		searchable = false,
		item
	}: {
		label: string;
		options: FilterOption<T>[];
		selected: T[];
		searchable?: boolean;
		/** Optional custom renderer for an option row. */
		item?: Snippet<[FilterOption<T>]>;
	} = $props();

	let open = $state(false);
	let query = $state('');

	const visible = $derived(
		query ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase())) : options
	);

	function toggle(v: T) {
		selected = selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v];
	}

	const summary = $derived.by(() => {
		if (!selected.length) return '';
		if (selected.length === 1) return options.find((o) => o.value === selected[0])?.label ?? '1';
		return `${selected.length}`;
	});
</script>

<Popover.Root bind:open onOpenChange={(o) => !o && (query = '')}>
	<Popover.Trigger
		class={cn(
			'inline-flex h-7 shrink-0 items-center gap-1 rounded-md border px-2 text-xs font-medium whitespace-nowrap transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/40',
			selected.length ? 'border-foreground/20 bg-accent text-foreground' : 'border-dashed text-muted-foreground'
		)}
	>
		{label}
		{#if summary}
			<span class="text-muted-foreground/60">·</span>
			<span class="max-w-28 truncate text-foreground">{summary}</span>
		{/if}
		<ChevronDown class="size-3 opacity-60" />
	</Popover.Trigger>
	<Popover.Content class="w-64 p-1" align="start">
		{#if searchable}
			<input
				class="mb-1 h-7 w-full rounded-md border-0 bg-muted px-2 text-xs outline-none placeholder:text-muted-foreground/70"
				placeholder={`Filter ${label.toLowerCase()}…`}
				bind:value={query}
			/>
		{/if}
		<div class="max-h-72 overflow-y-auto scrollbar-thin" role="listbox" aria-multiselectable="true" aria-label={label}>
			{#each visible as o, i (o.value)}
				{const on = $derived(selected.includes(o.value))}
				{#if o.group && o.group !== visible[i - 1]?.group}
					<div class="px-2 pt-2 pb-1 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">{o.group}</div>
				{/if}
				<button
					type="button"
					role="option"
					aria-selected={on}
					class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs outline-none hover:bg-accent focus-visible:bg-accent"
					onclick={() => toggle(o.value)}
				>
					<span
						class={cn(
							'flex size-3.5 shrink-0 items-center justify-center rounded-[3px] border',
							on ? 'border-primary bg-primary text-primary-foreground' : 'border-input'
						)}
					>
						{#if on}<Check class="size-2.5" strokeWidth={3} />{/if}
					</span>
					<span class="min-w-0 flex-1 truncate">
						{#if item}{@render item(o)}{:else}{o.label}{/if}
					</span>
					{#if o.hint}<span class="shrink-0 text-[11px] text-muted-foreground tabular-nums">{o.hint}</span>{/if}
				</button>
			{:else}
				<div class="px-2 py-3 text-center text-xs text-muted-foreground">No matches</div>
			{/each}
		</div>
		{#if selected.length}
			<div class="mt-1 border-t pt-1">
				<button type="button" class="w-full rounded-md px-2 py-1.5 text-left text-xs text-muted-foreground hover:bg-accent" onclick={() => (selected = [])}>
					Clear {label.toLowerCase()}
				</button>
			</div>
		{/if}
	</Popover.Content>
</Popover.Root>
