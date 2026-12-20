<script lang="ts">
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import AudienceLibrary from '$lib/components/audiences/audience-library.svelte';
	import AudienceWorkspace from '$lib/components/audiences/audience-workspace.svelte';
	import DiscardDialog from '$lib/components/audiences/discard-dialog.svelte';
	import { workspace } from '$lib/components/audiences/workspace.svelte';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { cn } from '$lib/utils';

	// Deep-link support: /audiences?id=aud_all_engineering
	const requested = $derived(page.url.searchParams.get('id'));
	$effect(() => {
		const id = requested;
		untrack(() => {
			if (id && id !== workspace.selectedId && audienceStore.get(id)) workspace.select(id);
			else workspace.ensureSelection(id);
		});
	});

	const total = $derived(audienceStore.audiences.length);
</script>

<svelte:head>
	<title>{workspace.draft ? `${workspace.draft.name} · ` : ''}Audiences · Cadence</title>
</svelte:head>

<div class="flex h-full min-h-0">
	<!-- Library (master) -->
	<aside
		class={cn(
			'w-full min-w-0 flex-col border-r bg-surface/50 lg:flex lg:w-[320px] lg:shrink-0',
			workspace.mobileDetail ? 'hidden' : 'flex'
		)}
		aria-label="Audience library"
	>
		<div class="border-b px-4 pt-4 pb-3">
			<h1 class="text-[17px] font-semibold tracking-tight">Audiences</h1>
			<p class="mt-0.5 text-[12px] text-muted-foreground">
				{total} live audiences over the Workday directory · zero-copy
			</p>
		</div>
		<div class="min-h-0 flex-1">
			<AudienceLibrary />
		</div>
	</aside>

	<!-- Workspace (detail) -->
	<section
		class={cn('min-w-0 flex-1 overflow-y-auto scrollbar-thin lg:block', workspace.mobileDetail ? 'block' : 'hidden')}
		aria-label="Audience workspace"
	>
		{#if workspace.draft && workspace.result}
			<AudienceWorkspace />
		{:else}
			<div class="flex h-full items-center justify-center p-10 text-sm text-muted-foreground">Select an audience</div>
		{/if}
	</section>
</div>

<DiscardDialog />
