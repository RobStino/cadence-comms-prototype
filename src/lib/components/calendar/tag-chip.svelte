<script lang="ts">
	import ShieldAlert from 'lucide-svelte/icons/shield-alert';
	import { isProtectedTag } from '$lib/data/comms-logic';
	import { cn } from '$lib/utils';

	let { tag, class: className, onremove }: { tag: string; class?: string; onremove?: () => void } = $props();
	const prot = $derived(isProtectedTag(tag));
</script>

<span
	class={cn(
		'inline-flex items-center gap-1 rounded-md border px-1.5 py-px text-[11px] leading-4 font-medium whitespace-nowrap',
		prot ? 'border-orange-200 bg-orange-50 text-orange-800' : 'border-border bg-background text-muted-foreground',
		className
	)}
	title={prot ? 'Protected tag — requires Tier 4 dual control' : undefined}
>
	{#if prot}<ShieldAlert class="size-3" />{:else}<span class="opacity-60">#</span>{/if}{tag}
	{#if onremove}
		<button type="button" class="-mr-0.5 ml-0.5 opacity-60 hover:opacity-100" onclick={onremove} aria-label={`Remove ${tag}`}>×</button>
	{/if}
</span>
