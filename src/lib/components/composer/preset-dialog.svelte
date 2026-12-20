<script lang="ts">
	import FilePlus from 'lucide-svelte/icons/file-plus';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Avatar } from '$lib/components/ui/avatar';
	import { FORMAT_LABELS, CHANNEL_LABELS } from '$lib/data/meta';
	import { getEmployee } from '$lib/data/employees';
	import { cn } from '$lib/utils';
	import { composer } from './composer.svelte';
	import { PRESETS, type Preset } from './presets';

	const hasContent = $derived((composer.draft?.blocks.length ?? 0) > 0);

	function apply(p: Preset) {
		composer.applyPreset(p);
	}
</script>

<Dialog.Root bind:open={composer.presetOpen}>
	<Dialog.Content class="max-w-3xl gap-3 p-0">
		<Dialog.Header class="border-b px-5 pt-5 pb-3">
			<Dialog.Title>Start from a format</Dialog.Title>
			<Dialog.Description>
				Each format loads proven blocks, a sender default, channels and tags.
				{#if hasContent}<span class="font-medium text-amber-700">Applying a format replaces the current content.</span>{/if}
			</Dialog.Description>
		</Dialog.Header>
		<div class="grid gap-2 px-5 sm:grid-cols-2">
			{#each PRESETS as p (p.format)}
				{const leader = $derived(getEmployee(p.leaderId))}
				<button
					type="button"
					class={cn(
						'group flex items-start gap-3 rounded-lg border bg-background p-3 text-left transition-colors hover:border-foreground/25 hover:bg-surface focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none',
						composer.draft?.format === p.format && hasContent && 'border-brand/40 bg-brand/[0.03]'
					)}
					onclick={() => apply(p)}
				>
					<span class="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-lg">{p.emoji}</span>
					<span class="min-w-0 flex-1">
						<span class="flex items-center gap-2 text-[13px] font-semibold">{FORMAT_LABELS[p.format]}</span>
						<span class="mt-0.5 block text-xs text-muted-foreground">{p.description}</span>
						<span class="mt-1.5 flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground">
							{#if leader}
								<span class="inline-flex items-center gap-1 rounded bg-red-50 px-1 text-red-700"><Avatar name={leader.name} size="xs" class="size-3.5 text-[7px]" /> {leader.name} via app</span>
							{:else}
								<span class="rounded bg-muted px-1">Org sender</span>
							{/if}
							<span class="rounded bg-muted px-1">{p.blocks.length} blocks</span>
							<span class="rounded bg-muted px-1">{(['slack', 'teams', 'email'] as const).filter((c) => p.channels[c]).map((c) => CHANNEL_LABELS[c]).join(' · ')}</span>
						</span>
					</span>
				</button>
			{/each}
		</div>
		<Dialog.Footer class="border-t px-5 py-3">
			<Button variant="ghost" onclick={() => (composer.presetOpen = false)}>
				<FilePlus /> {hasContent ? 'Keep current content' : 'Start blank'}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
