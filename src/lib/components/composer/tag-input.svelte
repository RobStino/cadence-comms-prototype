<script lang="ts">
	import ShieldAlert from 'lucide-svelte/icons/shield-alert';
	import Plus from 'lucide-svelte/icons/plus';
	import TagChip from '$lib/components/calendar/tag-chip.svelte';
	import { PROTECTED_TAGS, SUGGESTED_TAGS } from '$lib/data/messages';
	import { isProtectedTag } from '$lib/data/comms-logic';
	import { comms } from '$lib/stores/comms.svelte';
	import { cn } from '$lib/utils';
	import { composer } from './composer.svelte';

	const d = $derived(composer.draft!);
	let query = $state('');
	let focused = $state(false);
	let active = $state(0);

	const pool = $derived([...new Set([...SUGGESTED_TAGS, ...comms.allTags])].sort());
	const suggestions = $derived.by(() => {
		const q = query.trim().toLowerCase();
		const avail = pool.filter((t) => !d.tags.some((x) => x.toLowerCase() === t.toLowerCase()));
		const list = q ? avail.filter((t) => t.toLowerCase().includes(q)) : avail;
		return list.slice(0, 8);
	});
	const canCreate = $derived(!!query.trim() && !pool.some((t) => t.toLowerCase() === query.trim().toLowerCase()) && !d.tags.includes(query.trim()));

	function add(tag: string) {
		const t = tag.trim().replace(/^#/, '');
		if (!t || d.tags.some((x) => x.toLowerCase() === t.toLowerCase())) return;
		d.tags.push(t);
		query = '';
		active = 0;
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' || e.key === ',') {
			e.preventDefault();
			add(suggestions[active] && !canCreate ? suggestions[active]! : query);
		} else if (e.key === 'ArrowDown') {
			e.preventDefault();
			active = Math.min(active + 1, suggestions.length - 1);
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			active = Math.max(active - 1, 0);
		} else if (e.key === 'Backspace' && !query && d.tags.length) d.tags.pop();
		else if (e.key === 'Escape') (e.currentTarget as HTMLInputElement).blur();
	}
</script>

<div class="space-y-2.5">
	<div class="relative">
		<div class="flex min-h-9 flex-wrap items-center gap-1 rounded-md border bg-background px-1.5 py-1 shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/30">
			{#each d.tags as t, i (t)}
				<TagChip tag={t} onremove={() => d.tags.splice(i, 1)} />
			{/each}
			<input
				bind:value={query}
				class="h-6 min-w-24 flex-1 bg-transparent px-1 text-[13px] outline-none placeholder:text-muted-foreground/70"
				placeholder={d.tags.length ? 'Add tag…' : 'Add tags (type to search)…'}
				aria-label="Add tag"
				role="combobox"
				aria-expanded={focused && (suggestions.length > 0 || canCreate)}
				aria-controls="tag-suggestions"
				onfocus={() => (focused = true)}
				onblur={() => setTimeout(() => (focused = false), 120)}
				oninput={() => (active = 0)}
				{onkeydown}
			/>
		</div>
		{#if focused && (suggestions.length || canCreate)}
			<div id="tag-suggestions" role="listbox" class="absolute inset-x-0 top-full z-20 mt-1 rounded-lg border bg-popover p-1 shadow-lg">
				{#if canCreate}
					<button type="button" class="flex w-full items-center gap-1.5 rounded-md px-2 py-1 text-left text-xs hover:bg-accent" onmousedown={(e) => e.preventDefault()} onclick={() => add(query)}>
						<Plus class="size-3" /> Create tag “{query.trim()}”
					</button>
				{/if}
				{#each suggestions as s, i (s)}
					<button
						type="button"
						role="option"
						aria-selected={i === active}
						class={cn('flex w-full items-center gap-1.5 rounded-md px-2 py-1 text-left text-xs hover:bg-accent', i === active && !canCreate && 'bg-accent')}
						onmousedown={(e) => e.preventDefault()}
						onclick={() => add(s)}
					>
						{#if isProtectedTag(s)}<ShieldAlert class="size-3 text-orange-600" />{:else}<span class="w-3 text-center text-muted-foreground">#</span>{/if}
						{s}
						{#if isProtectedTag(s)}<span class="ml-auto text-[10px] text-orange-700">Protected · Tier 4</span>{/if}
					</button>
				{/each}
			</div>
		{/if}
	</div>
	<div class="flex flex-wrap items-center gap-1.5">
		<span class="text-[11px] text-muted-foreground">Protected:</span>
		{#each PROTECTED_TAGS as t (t)}
			{const on = $derived(d.tags.some((x) => x.toLowerCase() === t.toLowerCase()))}
			<button
				type="button"
				class={cn(
					'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium transition-colors',
					on ? 'border-orange-300 bg-orange-100 text-orange-900' : 'border-dashed border-orange-200 text-orange-700 hover:bg-orange-50'
				)}
				aria-pressed={on}
				onclick={() => (on ? (d.tags = d.tags.filter((x) => x.toLowerCase() !== t.toLowerCase())) : add(t))}
			>
				<ShieldAlert class="size-3" />{t}
			</button>
		{/each}
		<span class="text-[11px] text-muted-foreground">→ Tier 4 dual control</span>
	</div>
</div>
