<script lang="ts" module>
	import { tv, type VariantProps } from 'tailwind-variants';
	export const sheetVariants = tv({
		base: 'fixed z-50 flex flex-col bg-background shadow-xl outline-none transition ease-out',
		variants: {
			side: {
				top: 'inset-x-0 top-0 h-auto border-b',
				bottom: 'inset-x-0 bottom-0 h-auto max-h-[90dvh] rounded-t-xl border-t',
				left: 'inset-y-0 left-0 h-full w-3/4 max-w-xs border-r',
				right: 'inset-y-0 right-0 h-full w-full border-l sm:max-w-md'
			}
		},
		defaultVariants: { side: 'right' }
	});
	export type Side = VariantProps<typeof sheetVariants>['side'];
</script>

<script lang="ts">
	import { Dialog as SheetPrimitive } from 'bits-ui';
	import X from 'lucide-svelte/icons/x';
	import type { Snippet } from 'svelte';
	import { fly, fade } from 'svelte/transition';
	import { cn, type WithoutChildrenOrChild } from '$lib/utils';

	let {
		ref = $bindable(null),
		class: className,
		side = 'right',
		portalProps,
		children,
		showCloseButton = true,
		...restProps
	}: WithoutChildrenOrChild<SheetPrimitive.ContentProps> & {
		portalProps?: SheetPrimitive.PortalProps;
		side?: Side;
		children: Snippet;
		showCloseButton?: boolean;
	} = $props();

	const flyParams = $derived(
		side === 'left'
			? { x: -320, duration: 200 }
			: side === 'right'
				? { x: 400, duration: 200 }
				: side === 'top'
					? { y: -200, duration: 200 }
					: { y: 300, duration: 200 }
	);
</script>

<SheetPrimitive.Portal {...portalProps}>
	<SheetPrimitive.Overlay forceMount>
		{#snippet child({ props, open })}
			{#if open}
				<div {...props} class="fixed inset-0 z-50 bg-black/40" transition:fade={{ duration: 150 }}></div>
			{/if}
		{/snippet}
	</SheetPrimitive.Overlay>
	<SheetPrimitive.Content bind:ref forceMount {...restProps}>
		{#snippet child({ props, open })}
			{#if open}
				<div
					{...props}
					data-slot="sheet-content"
					class={cn(sheetVariants({ side }), className)}
					transition:fly={flyParams}
				>
					{@render children?.()}
					{#if showCloseButton}
						<SheetPrimitive.Close
							class="absolute top-3.5 right-3.5 rounded-md p-1 text-muted-foreground opacity-70 transition-opacity hover:bg-accent hover:opacity-100 focus-visible:outline-none"
						>
							<X class="size-4" />
							<span class="sr-only">Close</span>
						</SheetPrimitive.Close>
					{/if}
				</div>
			{/if}
		{/snippet}
	</SheetPrimitive.Content>
</SheetPrimitive.Portal>
