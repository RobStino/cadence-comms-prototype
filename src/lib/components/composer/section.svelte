<script lang="ts">
	import type { Snippet } from 'svelte';
	import type IconType from 'lucide-svelte/icons/blocks';
	import { cn } from '$lib/utils';

	let {
		id,
		title,
		description,
		icon: Icon,
		aside,
		children,
		class: className
	}: {
		id?: string;
		title: string;
		description?: string;
		icon?: typeof IconType;
		aside?: Snippet;
		children: Snippet;
		class?: string;
	} = $props();
</script>

<section {id} class={cn('scroll-mt-4 rounded-xl border bg-card', className)}>
	<header class="flex items-start gap-2.5 px-4 pt-3.5 pb-2.5">
		{#if Icon}<span class="mt-px inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"><Icon class="size-3.5" /></span>{/if}
		<div class="min-w-0 flex-1">
			<h2 class="text-[13px] font-semibold">{title}</h2>
			{#if description}<p class="text-xs text-muted-foreground">{description}</p>{/if}
		</div>
		{#if aside}<div class="shrink-0">{@render aside()}</div>{/if}
	</header>
	<div class="px-4 pb-4">
		{@render children()}
	</div>
</section>
