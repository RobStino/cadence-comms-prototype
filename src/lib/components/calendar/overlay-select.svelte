<script lang="ts">
	import Eye from 'lucide-svelte/icons/eye';
	import Check from 'lucide-svelte/icons/check';
	import X from 'lucide-svelte/icons/x';
	import * as Popover from '$lib/components/ui/popover';
	import { comms } from '$lib/stores/comms.svelte';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { cn } from '$lib/utils';

	let open = $state(false);
	const current = $derived(audienceStore.get(comms.overlayAudienceId));

	function pick(id: string | null) {
		comms.overlayAudienceId = id;
		open = false;
	}
</script>

<div class="inline-flex items-center">
	<Popover.Root bind:open>
		<Popover.Trigger
			class={cn(
				'inline-flex h-7 items-center gap-1.5 border px-2 text-xs font-medium whitespace-nowrap outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/40',
				current ? 'rounded-l-md border-brand/40 bg-brand/5 text-brand' : 'rounded-md text-muted-foreground'
			)}
			title="Audience overlay — highlight everything one group will receive"
		>
			<Eye class="size-3.5" />
			{#if current}
				<span class="max-w-36 truncate">{current.name}</span>
			{:else}
				<span>Overlay</span><span class="-ml-0.5 hidden lg:inline">audience</span>
			{/if}
		</Popover.Trigger>
		<Popover.Content class="w-72 p-1" align="start">
			<div class="px-2 pt-1.5 pb-1 text-[11px] text-muted-foreground">
				Highlight every message a group will receive and show its weekly load.
			</div>
			<button type="button" class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent" onclick={() => pick(null)}>
				<span class="flex size-3.5 items-center justify-center">{#if !current}<Check class="size-3" />{/if}</span>
				No overlay
			</button>
			<div class="my-1 border-t"></div>
			<div class="max-h-72 overflow-y-auto scrollbar-thin">
				{#each audienceStore.audiences as a (a.id)}
					<button type="button" class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent" onclick={() => pick(a.id)}>
						<span class="flex size-3.5 items-center justify-center">{#if current?.id === a.id}<Check class="size-3" />{/if}</span>
						<span class="min-w-0 flex-1 truncate">{a.name}</span>
						<span class="text-[11px] text-muted-foreground tabular-nums">{audienceStore.size(a.id)}</span>
					</button>
				{/each}
			</div>
		</Popover.Content>
	</Popover.Root>
	{#if current}
		<button
			type="button"
			class="inline-flex h-7 items-center rounded-r-md border border-l-0 border-brand/40 bg-brand/5 px-1.5 text-brand hover:bg-brand/10"
			onclick={() => pick(null)}
			aria-label="Clear audience overlay"
		>
			<X class="size-3" />
		</button>
	{/if}
</div>
