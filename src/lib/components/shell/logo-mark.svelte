<script lang="ts">
	import { cn } from '$lib/utils';
	let { class: className }: { class?: string } = $props();
</script>

<!-- Cadence mark: three rising "beats" in a rounded square -->
<span
	class={cn(
		'inline-flex size-7 shrink-0 items-center justify-center rounded-[7px] bg-primary text-primary-foreground shadow-xs',
		className
	)}
	aria-hidden="true"
>
	<svg viewBox="0 0 20 20" class="size-[15px]" fill="currentColor">
		<rect x="3" y="10" width="3" height="6" rx="1.5" />
		<rect x="8.5" y="6.5" width="3" height="9.5" rx="1.5" opacity="0.85" />
		<rect x="14" y="3" width="3" height="13" rx="1.5" opacity="0.7" />
	</svg>
</span>
