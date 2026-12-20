<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';

	let {
		title,
		description,
		actions,
		class: className
	}: { title: string; description?: string; actions?: Snippet; class?: string } = $props();
</script>

<div class={cn('flex flex-wrap items-end justify-between gap-3 border-b px-4 py-4 md:px-6', className)}>
	<div class="min-w-0">
		<h1 class="text-[17px] font-semibold tracking-tight">{title}</h1>
		{#if description}
			<p class="mt-0.5 text-[13px] text-muted-foreground">{description}</p>
		{/if}
	</div>
	{#if actions}
		<div class="flex items-center gap-2">{@render actions()}</div>
	{/if}
</div>
