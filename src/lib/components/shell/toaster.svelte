<script lang="ts">
	import { fly } from 'svelte/transition';
	import X from 'lucide-svelte/icons/x';
	import CheckCircle from 'lucide-svelte/icons/circle-check';
	import AlertTriangle from 'lucide-svelte/icons/triangle-alert';
	import XCircle from 'lucide-svelte/icons/circle-x';
	import Info from 'lucide-svelte/icons/info';
	import { ui } from '$lib/stores/ui.svelte';

	const icons = { default: Info, success: CheckCircle, warning: AlertTriangle, danger: XCircle };
	const tones = {
		default: 'text-muted-foreground',
		success: 'text-emerald-600',
		warning: 'text-amber-600',
		danger: 'text-red-600'
	};
</script>

<div
	class="pointer-events-none fixed inset-x-3 bottom-3 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[360px]"
	aria-live="polite"
>
	{#each ui.toasts as t (t.id)}
		{const Icon = $derived(icons[t.tone])}
		<div
			class="pointer-events-auto flex w-full items-start gap-2.5 rounded-lg border bg-background p-3 shadow-lg"
			transition:fly={{ y: 12, duration: 180 }}
		>
			<Icon class="mt-px size-4 shrink-0 {tones[t.tone]}" />
			<div class="min-w-0 flex-1">
				<div class="text-[13px] font-medium">{t.title}</div>
				{#if t.description}
					<div class="mt-0.5 text-xs text-muted-foreground">{t.description}</div>
				{/if}
			</div>
			{#if t.action}
				<button
					type="button"
					class="shrink-0 rounded-md border px-2 py-0.5 text-xs font-medium hover:bg-accent"
					onclick={() => {
						t.action?.onClick();
						ui.dismiss(t.id);
					}}>{t.action.label}</button
				>
			{/if}
			<button type="button" class="shrink-0 text-muted-foreground hover:text-foreground" onclick={() => ui.dismiss(t.id)} aria-label="Dismiss">
				<X class="size-3.5" />
			</button>
		</div>
	{/each}
</div>
