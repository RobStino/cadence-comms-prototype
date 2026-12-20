<script lang="ts">
	import ShieldCheck from 'lucide-svelte/icons/shield-check';
	import ChevronDown from 'lucide-svelte/icons/chevron-down';
	import type { ConfirmationTier } from '$lib/types';
	import * as Popover from '$lib/components/ui/popover';
	import { TIER_META } from '$lib/data/meta';
	import { cn } from '$lib/utils';
	import { composer } from './composer.svelte';

	const tiers: ConfirmationTier[] = [1, 2, 3, 4, 5];
	const tier = $derived(composer.tier);
	const triggered = $derived(new Set(tier?.reasons.map((r) => r.tier) ?? []));
</script>

{#if tier}
	<Popover.Root>
		<Popover.Trigger
			class={cn(
				'inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap transition-[box-shadow,background-color] outline-none hover:ring-2 hover:ring-border focus-visible:ring-[3px] focus-visible:ring-ring/40',
				TIER_META[tier.tier].tone
			)}
			aria-label={`Confirmation tier ${tier.tier}: ${tier.label}. Show why.`}
		>
			<ShieldCheck class="size-3.5" />
			<span class="font-semibold tabular-nums">Tier {tier.tier}</span>
			<span class="hidden opacity-80 sm:inline">· {tier.label}</span>
			<ChevronDown class="size-3 opacity-60" />
		</Popover.Trigger>
		<Popover.Content class="w-[min(360px,calc(100vw-1.5rem))] p-0" align="end">
			<div class="border-b px-3.5 py-3">
				<div class="text-[13px] font-semibold">Confirmation tier {tier.tier} · {tier.label}</div>
				<p class="mt-0.5 text-xs text-muted-foreground">{tier.requirement}</p>
			</div>
			<div class="px-3.5 py-2.5">
				<div class="mb-1.5 text-[11px] font-medium text-muted-foreground uppercase">Why this tier applies</div>
				<ul class="space-y-1.5">
					{#each tier.reasons as r (r.text)}
						<li class="flex items-start gap-2 text-xs">
							<span class={cn('mt-px rounded px-1 text-[10px] font-semibold tabular-nums', TIER_META[r.tier].tone)}>T{r.tier}</span>
							<span>{r.text}</span>
						</li>
					{/each}
				</ul>
			</div>
			<ol class="space-y-0.5 border-t bg-surface px-2 py-2">
				{#each tiers as t (t)}
					<li
						class={cn(
							'flex items-center gap-2 rounded-md px-1.5 py-1 text-xs',
							t === tier.tier ? 'bg-background font-medium shadow-xs ring-1 ring-border' : 'text-muted-foreground'
						)}
					>
						<span class={cn('w-6 rounded px-1 text-center text-[10px] font-semibold tabular-nums', triggered.has(t) || t === tier.tier ? TIER_META[t].tone : 'bg-muted')}>T{t}</span>
						<span class="flex-1">{TIER_META[t].label}</span>
						{#if t === tier.tier}<span class="text-[10px] text-muted-foreground">applies</span>{:else if triggered.has(t)}<span class="text-[10px]">also triggered</span>{/if}
					</li>
				{/each}
			</ol>
		</Popover.Content>
	</Popover.Root>
{/if}
