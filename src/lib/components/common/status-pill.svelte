<script lang="ts">
	import type { MessageStatus } from '$lib/types';
	import { STATUS_META } from '$lib/data/meta';
	import { cn } from '$lib/utils';

	let { status, class: className }: { status: MessageStatus; class?: string } = $props();
	const meta = $derived(STATUS_META[status]);
</script>

<span
	class={cn(
		'inline-flex items-center gap-1.5 rounded-md border px-1.5 py-px text-[11px] font-medium whitespace-nowrap',
		meta.pill,
		className
	)}
>
	<span class={cn('size-1.5 rounded-full', meta.dot)}></span>
	{meta.label}
</span>
