<script lang="ts">
	import Search from 'lucide-svelte/icons/search';
	import Plus from 'lucide-svelte/icons/plus';
	import Check from 'lucide-svelte/icons/check';
	import X from 'lucide-svelte/icons/x';
	import type { Audience } from '$lib/types';
	import { employees, employeeById } from '$lib/data/employees';
	import { Avatar } from '$lib/components/ui/avatar';
	import { Input } from '$lib/components/ui/input';
	import { Button } from '$lib/components/ui/button';

	let { audience }: { audience: Audience } = $props();

	let q = $state('');
	const members = $derived(new Set(audience.staticMemberIds));
	const results = $derived.by(() => {
		const s = q.trim().toLowerCase();
		const list = s
			? employees.filter((e) => `${e.name} ${e.title} ${e.department} ${e.team} ${e.location ?? ''} ${e.email}`.toLowerCase().includes(s))
			: employees;
		return { total: list.length, shown: list.slice(0, 40) };
	});

	function toggle(id: string) {
		if (members.has(id)) audience.staticMemberIds = audience.staticMemberIds.filter((x) => x !== id);
		else audience.staticMemberIds.push(id);
	}
	function addAllShown() {
		for (const e of results.shown) if (!members.has(e.id)) audience.staticMemberIds.push(e.id);
	}
</script>

<div class="grid gap-3 lg:grid-cols-2">
	<div class="min-w-0 rounded-lg border">
		<div class="flex items-center justify-between gap-2 border-b px-3 py-2">
			<div class="text-xs font-medium">Directory <span class="text-muted-foreground">· {employees.length} people</span></div>
			{#if q.trim()}
				<Button variant="ghost" size="xs" onclick={addAllShown}><Plus /> Add {Math.min(results.total, 40)} shown</Button>
			{/if}
		</div>
		<div class="relative border-b p-2">
			<Search class="pointer-events-none absolute top-1/2 left-4 size-3.5 -translate-y-1/2 text-muted-foreground" />
			<Input bind:value={q} placeholder="Search name, title, team, location…" class="pl-7" />
		</div>
		<ul class="max-h-80 divide-y overflow-y-auto scrollbar-thin">
			{#each results.shown as e (e.id)}
				{const on = $derived(members.has(e.id))}
				<li>
					<button
						type="button"
						class="flex w-full items-center gap-2.5 px-3 py-1.5 text-left hover:bg-surface focus-visible:bg-accent focus-visible:outline-none"
						onclick={() => toggle(e.id)}
						aria-pressed={on}
					>
						<Avatar name={e.name} size="sm" />
						<span class="min-w-0 flex-1">
							<span class="block truncate text-[13px] font-medium">{e.name}</span>
							<span class="block truncate text-[11px] text-muted-foreground">{e.title} · {e.location ?? 'Location missing'}</span>
						</span>
						{#if on}
							<span class="flex items-center gap-1 text-[11px] font-medium text-emerald-700"><Check class="size-3.5" /> Added</span>
						{:else}
							<span class="flex items-center gap-1 text-[11px] text-muted-foreground"><Plus class="size-3.5" /> Add</span>
						{/if}
					</button>
				</li>
			{/each}
		</ul>
		{#if results.total > results.shown.length}
			<div class="border-t px-3 py-1.5 text-[11px] text-muted-foreground">
				Showing 40 of {results.total} — refine your search to find more.
			</div>
		{/if}
	</div>

	<div class="min-w-0 rounded-lg border">
		<div class="flex items-center justify-between gap-2 border-b px-3 py-2">
			<div class="text-xs font-medium">List members <span class="text-muted-foreground tabular-nums">· {audience.staticMemberIds.length}</span></div>
			{#if audience.staticMemberIds.length}
				<Button variant="ghost" size="xs" onclick={() => (audience.staticMemberIds = [])}>Clear all</Button>
			{/if}
		</div>
		<div class="flex max-h-[23rem] flex-wrap content-start gap-1.5 overflow-y-auto p-3 scrollbar-thin">
			{#each audience.staticMemberIds as id (id)}
				{const e = $derived(employeeById.get(id))}
				{#if e}
					<span class="inline-flex items-center gap-1.5 rounded-full border bg-background py-0.5 pr-1 pl-0.5 text-xs">
						<Avatar name={e.name} size="xs" />
						<span class="max-w-[140px] truncate">{e.name}</span>
						<button
							type="button"
							class="rounded-full p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
							aria-label={`Remove ${e.name}`}
							onclick={() => toggle(id)}><X class="size-3" /></button
						>
					</span>
				{/if}
			{:else}
				<div class="w-full py-8 text-center text-xs text-muted-foreground">
					No one yet. Search the directory and click people to add them.
				</div>
			{/each}
		</div>
	</div>
</div>
