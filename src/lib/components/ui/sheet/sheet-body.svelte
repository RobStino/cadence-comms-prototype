<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '$lib/utils';

	let { ref = $bindable(null), class: className, children, ...restProps }: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div bind:this={ref} data-slot="sheet-body" class={cn('flex-1 overflow-y-auto px-4 py-4 scrollbar-thin', className)} {...restProps}>
	{@render children?.()}
</div>
