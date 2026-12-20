<script lang="ts">
	import { Tooltip as TooltipPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import Content from './tooltip-content.svelte';

	/** Convenience wrapper: <SimpleTooltip text="..."><button/></SimpleTooltip> */
	let {
		text,
		side = 'top',
		disabled = false,
		children
	}: {
		text: string;
		side?: 'top' | 'right' | 'bottom' | 'left';
		disabled?: boolean;
		children: Snippet<[Record<string, unknown>]>;
	} = $props();
</script>

{#if disabled}
	{@render children({})}
{:else}
	<TooltipPrimitive.Root>
		<TooltipPrimitive.Trigger>
			{#snippet child({ props })}
				{@render children(props)}
			{/snippet}
		</TooltipPrimitive.Trigger>
		<Content {side}>{text}</Content>
	</TooltipPrimitive.Root>
{/if}
