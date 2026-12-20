<script lang="ts">
	import type { ConfirmationTier } from '$lib/types';
	import { TIER_META } from '$lib/data/meta';
	import { cn } from '$lib/utils';

	let { tier, compact = false, class: className }: { tier: ConfirmationTier; compact?: boolean; class?: string } = $props();
</script>

<span
	class={cn(
		'inline-flex items-center gap-1 rounded-md px-1.5 py-px text-[11px] font-medium whitespace-nowrap',
		TIER_META[tier].tone,
		className
	)}
	title={`Tier ${tier}: ${TIER_META[tier].label}`}
>
	<span class="font-semibold tabular-nums">T{tier}</span>
	{#if !compact}<span class="opacity-80">{TIER_META[tier].label}</span>{/if}
</span>
