<script lang="ts">
	import { cn } from '$lib/utils';
	let { class: className }: { class?: string } = $props();
</script>

<!-- Northstar Labs org identity (placeholder logo) -->
<span class={cn('inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs', className)} aria-hidden="true">
	<svg viewBox="0 0 24 24" class="size-[60%]" fill="currentColor"><path d="M12 2.5l2.2 6.6 6.8.2-5.4 4.2 1.9 6.6L12 16.2l-5.5 3.9 1.9-6.6L3 9.3l6.8-.2z" /></svg>
</span>
