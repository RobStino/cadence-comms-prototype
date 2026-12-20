<script lang="ts">
	import TriangleAlert from 'lucide-svelte/icons/triangle-alert';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { workspace } from './workspace.svelte';

	let open = $derived(workspace.pendingDiscard !== null);
</script>

<Dialog.Root
	bind:open={() => open, (v) => { if (!v) workspace.pendingDiscard = null; }}
>
	<Dialog.Content class="max-w-md">
		<Dialog.Header>
			<Dialog.Title class="flex items-center gap-2">
				<span class="inline-flex size-7 items-center justify-center rounded-md bg-amber-500/12 text-amber-700"><TriangleAlert class="size-4" /></span>
				Discard unsaved changes?
			</Dialog.Title>
			<Dialog.Description>
				You have unsaved edits to “{workspace.draft?.name}”. Leaving now will discard them — the saved audience and any scheduled messages using it stay unchanged.
			</Dialog.Description>
		</Dialog.Header>
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (workspace.pendingDiscard = null)}>Keep editing</Button>
			<Button
				variant="outline"
				onclick={() => {
					workspace.save();
					workspace.confirmDiscard();
				}}>Save & continue</Button
			>
			<Button variant="destructive" onclick={() => workspace.confirmDiscard()}>Discard changes</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
