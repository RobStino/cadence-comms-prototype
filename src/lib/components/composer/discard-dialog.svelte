<script lang="ts">
	import TriangleAlert from 'lucide-svelte/icons/triangle-alert';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { composer } from './composer.svelte';

	const open = $derived(composer.pendingSwitch !== null);

	function keep() {
		const p = composer.pendingSwitch;
		composer.pendingSwitch = null;
		p?.keep();
	}
	function go(save: boolean) {
		const p = composer.pendingSwitch;
		composer.pendingSwitch = null;
		if (save) composer.save();
		p?.run();
	}
</script>

<Dialog.Root bind:open={() => open, (v) => { if (!v) keep(); }}>
	<Dialog.Content class="max-w-md">
		<Dialog.Header>
			<Dialog.Title class="flex items-center gap-2">
				<span class="inline-flex size-7 items-center justify-center rounded-md bg-amber-500/12 text-amber-700"><TriangleAlert class="size-4" /></span>
				Unsaved changes
			</Dialog.Title>
			<Dialog.Description>“{composer.draft?.title}” has edits that aren’t saved yet. Save them as a draft before you {composer.pendingSwitch?.label.toLowerCase()}?</Dialog.Description>
		</Dialog.Header>
		<Dialog.Footer>
			<Button variant="outline" onclick={keep}>Keep editing</Button>
			<Button variant="outline" onclick={() => go(false)}>Discard</Button>
			<Button onclick={() => go(true)}>Save draft & continue</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
