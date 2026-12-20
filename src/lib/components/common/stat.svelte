<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';

	let {
		label,
		value,
		hint,
		tone = 'default',
		children
	}: { label: string; value: string | number; hint?: string; tone?: 'default' | 'danger' | 'warning'; children?: Snippet } = $props();
</script>

<div class="rounded-lg border bg-card px-3.5 py-3">
	<div class="text-[11px] font-medium text-muted-foreground">{label}</div>
	<div
		class={cn(
			'mt-1 text-xl font-semibold tracking-tight tabular-nums',
			tone === 'danger' && 'text-red-600',
			tone === 'warning' && 'text-amber-600'
		)}
	>
		{value}
	</div>
	{#if hint}<div class="mt-0.5 text-[11px] text-muted-foreground">{hint}</div>{/if}
	{@render children?.()}
</div>
