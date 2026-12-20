<script lang="ts">
	import Search from 'lucide-svelte/icons/search';
	import X from 'lucide-svelte/icons/x';
	import ShieldAlert from 'lucide-svelte/icons/shield-alert';
	import type { ChannelKey, MessageStatus } from '$lib/types';
	import FilterSelect from './filter-select.svelte';
	import { comms } from '$lib/stores/comms.svelte';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { getEmployee } from '$lib/data/employees';
	import { CHANNEL_LABELS, STATUS_META, STATUS_ORDER } from '$lib/data/meta';
	import { isProtectedTag } from '$lib/data/comms-logic';
	import { PROTECTED_TAGS } from '$lib/data/messages';
	import { ORG_SENDER_NAME } from '$lib/data/clock';
	import { cn } from '$lib/utils';
	import type { FilterOption } from './ui';

	let { searchEl = $bindable(null) }: { searchEl?: HTMLInputElement | null } = $props();

	const f = $derived(comms.filters);

	const statusOptions: FilterOption<MessageStatus>[] = STATUS_ORDER.map((s) => ({ value: s, label: STATUS_META[s].label }));
	const statusHints = $derived(
		statusOptions.map((o) => ({ ...o, hint: String(comms.statusCounts[o.value]) }))
	);

	const audienceOptions = $derived(
		audienceStore.audiences.map((a) => ({ value: a.id, label: a.name, hint: String(audienceStore.size(a.id)) }))
	);

	const channelOptions: FilterOption<ChannelKey>[] = (['slack', 'teams', 'email'] as const).map((c) => ({ value: c, label: CHANNEL_LABELS[c] }));

	const ownerOptions = $derived(
		[...new Set([...comms.messages.map((m) => m.ownerId), ...comms.placeholders.map((p) => p.ownerId)])]
			.map((id) => ({ value: id, label: getEmployee(id)?.name ?? id }))
			.sort((a, b) => a.label.localeCompare(b.label))
	);

	/** Sender combines identity type (organization) and named leaders into one picker. */
	const ORG = '__org__';
	const senderOptions = $derived([
		{ value: ORG, label: ORG_SENDER_NAME, group: 'Organization' },
		...[...new Set(comms.messages.map((m) => m.sender.leaderId).filter((x): x is string => !!x))].map((id) => ({
			value: id,
			label: getEmployee(id)?.name ?? id,
			hint: getEmployee(id)?.title.split(',')[0],
			group: 'Leader via the app'
		}))
	]);
	const senderSelected = $derived([...(f.senderTypes.includes('organization') ? [ORG] : []), ...f.senderLeaderIds]);
	function setSender(v: string[]) {
		comms.filters.senderTypes = v.includes(ORG) ? ['organization'] : [];
		comms.filters.senderLeaderIds = v.filter((x) => x !== ORG);
	}

	const tagOptions = $derived([
		...PROTECTED_TAGS.map((t) => ({ value: t as string, label: t, group: 'Protected' })),
		...comms.allTags.filter((t) => !isProtectedTag(t)).map((t) => ({ value: t, label: t, group: 'Tags' }))
	]);

	interface Chip {
		key: string;
		label: string;
		value: string;
		protected?: boolean;
		remove: () => void;
	}

	const chips = $derived.by(() => {
		const out: Chip[] = [];
		const rm = <K extends keyof typeof f>(k: K, v: string) => () => {
			(comms.filters[k] as string[]) = (comms.filters[k] as string[]).filter((x) => x !== v);
		};
		if (f.search) out.push({ key: 'q', label: 'Search', value: `“${f.search}”`, remove: () => (comms.filters.search = '') });
		for (const v of f.statuses) out.push({ key: `s:${v}`, label: 'Status', value: STATUS_META[v].label, remove: rm('statuses', v) });
		for (const v of f.audienceIds) out.push({ key: `a:${v}`, label: 'Audience', value: audienceStore.get(v)?.name ?? v, remove: rm('audienceIds', v) });
		for (const v of f.channels) out.push({ key: `c:${v}`, label: 'Channel', value: CHANNEL_LABELS[v], remove: rm('channels', v) });
		for (const v of f.senderTypes) out.push({ key: `st:${v}`, label: 'Sender', value: ORG_SENDER_NAME, remove: rm('senderTypes', v) });
		for (const v of f.senderLeaderIds) out.push({ key: `sl:${v}`, label: 'Sender', value: getEmployee(v)?.name ?? v, remove: rm('senderLeaderIds', v) });
		for (const v of f.ownerIds) out.push({ key: `o:${v}`, label: 'Owner', value: getEmployee(v)?.name ?? v, remove: rm('ownerIds', v) });
		for (const v of f.tags) out.push({ key: `t:${v}`, label: 'Tag', value: v, protected: isProtectedTag(v), remove: rm('tags', v) });
		return out;
	});
</script>

<div class="space-y-2">
	<div class="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-thin">
		<label class="relative shrink-0">
			<span class="sr-only">Search messages</span>
			<Search class="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
			<input
				bind:this={searchEl}
				bind:value={comms.filters.search}
				placeholder="Search…"
				class="h-7 w-40 rounded-md border bg-background pr-7 pl-7 text-xs shadow-xs outline-none placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 sm:w-52"
				onkeydown={(e) => e.key === 'Escape' && (e.currentTarget.blur(), (comms.filters.search = ''))}
			/>
			<kbd class="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2 rounded border bg-muted px-1 font-sans text-[10px] text-muted-foreground">/</kbd>
		</label>
		<FilterSelect label="Audience" options={audienceOptions} bind:selected={comms.filters.audienceIds} searchable />
		<FilterSelect label="Channel" options={channelOptions} bind:selected={comms.filters.channels} />
		<FilterSelect label="Sender" options={senderOptions} bind:selected={() => senderSelected, setSender} />
		<FilterSelect label="Owner" options={ownerOptions} bind:selected={comms.filters.ownerIds} searchable />
		<FilterSelect label="Status" options={statusHints} bind:selected={comms.filters.statuses}>
			{#snippet item(o)}
				<span class="inline-flex items-center gap-1.5"><span class={cn('size-1.5 rounded-full', STATUS_META[o.value].dot)}></span>{o.label}</span>
			{/snippet}
		</FilterSelect>
		<FilterSelect label="Tag" options={tagOptions} bind:selected={comms.filters.tags} searchable>
			{#snippet item(o)}
				{#if isProtectedTag(o.value)}
					<span class="inline-flex items-center gap-1 text-orange-800"><ShieldAlert class="size-3" />{o.label}<span class="ml-1 rounded bg-orange-100 px-1 text-[10px] font-semibold">T4</span></span>
				{:else}
					<span><span class="text-muted-foreground">#</span>{o.label}</span>
				{/if}
			{/snippet}
		</FilterSelect>
	</div>

	{#if chips.length}
		<div class="flex flex-wrap items-center gap-1.5">
			{#each chips as c (c.key)}
				<span
					class={cn(
						'inline-flex h-6 items-center gap-1 rounded-md border pr-1 pl-2 text-[11px]',
						c.protected ? 'border-orange-200 bg-orange-50 text-orange-800' : 'bg-surface'
					)}
				>
					<span class="text-muted-foreground">{c.label}:</span>
					{#if c.protected}<ShieldAlert class="size-3" />{/if}
					<span class="font-medium">{c.value}</span>
					<button type="button" class="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground" onclick={c.remove} aria-label={`Remove ${c.label} filter ${c.value}`}>
						<X class="size-3" />
					</button>
				</span>
			{/each}
			<button type="button" class="h-6 rounded-md px-2 text-[11px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground" onclick={() => comms.resetFilters()}>
				Clear filters
			</button>
			<span class="text-[11px] text-muted-foreground tabular-nums">
				{comms.filteredMessages.length} of {comms.messages.length} messages
			</span>
		</div>
	{/if}
</div>
