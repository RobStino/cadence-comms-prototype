<script lang="ts">
	import ChevronsUpDown from 'lucide-svelte/icons/chevrons-up-down';
	import Check from 'lucide-svelte/icons/check';
	import Search from 'lucide-svelte/icons/search';
	import ShieldAlert from 'lucide-svelte/icons/shield-alert';
	import BadgeCheck from 'lucide-svelte/icons/badge-check';
	import ExternalLink from 'lucide-svelte/icons/external-link';
	import { base } from '$app/paths';
	import * as Popover from '$lib/components/ui/popover';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { cn, formatNumber } from '$lib/utils';
	import { composer } from './composer.svelte';

	let open = $state(false);
	let query = $state('');
	const list = $derived(
		audienceStore.audiences.filter((a) => !query || a.name.toLowerCase().includes(query.toLowerCase()))
	);
	const a = $derived(composer.audience);
	const r = $derived(composer.result);
	const reach = $derived(r?.channels);
	const total = $derived(r?.recipientIds.length ?? 0);
</script>

<div class="space-y-2.5">
	<Popover.Root bind:open onOpenChange={(o) => !o && (query = '')}>
		<Popover.Trigger
			class="flex h-9 w-full items-center gap-2 rounded-md border bg-background px-2.5 text-left text-[13px] shadow-xs outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/40"
			aria-label="Choose audience"
		>
			<span class="min-w-0 flex-1 truncate font-medium">{a?.name ?? 'Choose an audience'}</span>
			{#if a?.sensitive}<ShieldAlert class="size-3.5 text-amber-600" />{/if}
			<span class="text-xs text-muted-foreground tabular-nums">{formatNumber(total)}</span>
			<ChevronsUpDown class="size-3.5 text-muted-foreground" />
		</Popover.Trigger>
		<Popover.Content class="w-[min(380px,calc(100vw-1.5rem))] p-0" align="start">
			<div class="flex items-center gap-2 border-b px-2.5">
				<Search class="size-3.5 text-muted-foreground" />
				<input bind:value={query} class="h-9 flex-1 bg-transparent text-[13px] outline-none" placeholder="Search audiences…" aria-label="Search audiences" />
			</div>
			<div class="max-h-80 overflow-y-auto py-1 scrollbar-thin">
				{#each list as x (x.id)}
					<button
						type="button"
						class={cn('flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-accent', x.id === a?.id && 'bg-accent/60')}
						onclick={() => {
							if (composer.draft) composer.draft.audienceId = x.id;
							open = false;
						}}
					>
						<span class="min-w-0 flex-1">
							<span class="flex items-center gap-1 truncate text-[13px]">
								{x.name}
								{#if x.approved}<BadgeCheck class="size-3 text-sky-600" />{/if}
								{#if x.sensitive}<ShieldAlert class="size-3 text-amber-600" />{/if}
							</span>
							<span class="block truncate text-[11px] text-muted-foreground capitalize">{x.kind} · {x.description}</span>
						</span>
						<span class="text-xs text-muted-foreground tabular-nums">{formatNumber(audienceStore.size(x.id))}</span>
						{#if x.id === a?.id}<Check class="size-3.5" />{/if}
					</button>
				{/each}
			</div>
		</Popover.Content>
	</Popover.Root>

	{#if a && r && reach}
		<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
			<div class="rounded-lg border bg-surface px-2.5 py-2">
				<div class="text-[11px] text-muted-foreground">Deliverable</div>
				<div class="text-[15px] font-semibold tabular-nums">{formatNumber(total)}</div>
			</div>
			<div class="rounded-lg border bg-surface px-2.5 py-2" title="Leave of absence, notice period & legal hold — applied automatically">
				<div class="text-[11px] text-muted-foreground">Suppressed</div>
				<div class="text-[15px] font-semibold tabular-nums">{r.suppressed.length}</div>
			</div>
			<div class="col-span-2 rounded-lg border bg-surface px-2.5 py-2">
				<div class="text-[11px] text-muted-foreground">Reachable on</div>
				<div class="mt-0.5 flex flex-wrap gap-1 text-[11px] font-medium">
					<span class="rounded bg-[#4A154B]/10 px-1.5 text-[#4A154B] tabular-nums">Slack {reach.slack.reachable}</span>
					<span class="rounded bg-[#5059C9]/12 px-1.5 text-[#3d44a8] tabular-nums" title={`${reach.teams.mobileOnly} mobile-only`}>Teams {reach.teams.reachable}</span>
					<span class="rounded bg-sky-500/10 px-1.5 text-sky-700 tabular-nums">Email {reach.email.reachable}</span>
				</div>
			</div>
		</div>
		<div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
			{#if a.sensitive}<span class="inline-flex items-center gap-1 text-amber-700"><ShieldAlert class="size-3" /> Sensitive audience — Tier 3 verified approval</span>{/if}
			{#if composer.managerCount}<span>{composer.managerCount} people managers</span>{/if}
			<a class="ml-auto inline-flex items-center gap-1 hover:text-foreground" href={`${base}/audiences?id=${a.id}`}>Open in Audiences <ExternalLink class="size-3" /></a>
		</div>
	{/if}
</div>
