<script lang="ts">
	import { Popover as PopoverPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils';

	let {
		ref = $bindable(null),
		class: className,
		sideOffset = 6,
		align = 'start',
		portalProps,
		...restProps
	}: PopoverPrimitive.ContentProps & { portalProps?: PopoverPrimitive.PortalProps } = $props();
</script>

<PopoverPrimitive.Portal {...portalProps}>
	<PopoverPrimitive.Content
		bind:ref
		data-slot="popover-content"
		{sideOffset}
		{align}
		class={cn(
			'z-50 w-72 rounded-lg border bg-popover p-3 text-popover-foreground shadow-lg outline-none',
			className
		)}
		{...restProps}
	/>
</PopoverPrimitive.Portal>
