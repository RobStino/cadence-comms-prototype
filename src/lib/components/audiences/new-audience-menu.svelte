<script lang="ts">
	import Plus from 'lucide-svelte/icons/plus';
	import type { AudienceKind } from '$lib/types';
	import * as Popover from '$lib/components/ui/popover';
	import { buttonVariants } from '$lib/components/ui/button';
	import { KIND_META } from './shared';
	import { workspace } from './workspace.svelte';
	import { cn } from '$lib/utils';

	let { class: className }: { class?: string } = $props();
	let open = $state(false);
	const kinds: AudienceKind[] = ['dynamic', 'static', 'combined'];
</script>

<Popover.Root bind:open>
	<Popover.Trigger class={cn(buttonVariants({ size: 'sm' }), className)}>
		<Plus /> New audience
	</Popover.Trigger>
	<Popover.Content align="end" class="w-80 p-1">
		{#each kinds as k (k)}
			{const meta = $derived(KIND_META[k])}
			<button
				type="button"
				class="flex w-full items-start gap-2.5 rounded-md p-2 text-left hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
				onclick={() => {
					open = false;
					workspace.createNew(k);
				}}
			>
				<span class={cn('mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border', meta.tone)}>
					<meta.icon class="size-3.5" />
				</span>
				<span class="min-w-0">
					<span class="block text-[13px] font-medium">{meta.label}</span>
					<span class="block text-[11px] leading-snug text-muted-foreground">{meta.description}</span>
				</span>
			</button>
		{/each}
	</Popover.Content>
</Popover.Root>
