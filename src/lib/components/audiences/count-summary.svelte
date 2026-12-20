<script lang="ts">
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import type { AudienceResult } from '$lib/types';
	import { cn } from '$lib/utils';

	let { result, savedSize, dirty }: { result: AudienceResult; savedSize: number; dirty: boolean } = $props();

	const final = $derived(result.recipientIds.length);
	const delta = $derived(final - savedSize);
	const missingExcluded = $derived(result.missingIncluded ? 0 : result.missingData.length);
</script>

<div class="rounded-lg border bg-background">
	<div class="flex items-center justify-between border-b px-3 py-2">
		<span class="text-xs font-medium">Live member count</span>
		<span class="flex items-center gap-1.5 text-[11px] text-muted-foreground">
			<span class="relative flex size-1.5">
				<span class="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60"></span>
				<span class="relative inline-flex size-1.5 rounded-full bg-emerald-500"></span>
			</span>
			Workday · synced 6m ago
		</span>
	</div>
	<div class="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1 px-3 py-3 text-center">
		<div>
			<div class="text-lg font-semibold tabular-nums">{result.matchedIds.length}</div>
			<div class="text-[11px] text-muted-foreground">Matched</div>
		</div>
		<span class="text-xs text-muted-foreground">−</span>
		<div>
			<div class="text-lg font-semibold text-amber-700 tabular-nums">{result.suppressed.length}</div>
			<div class="text-[11px] text-muted-foreground">Suppressed</div>
		</div>
		<ArrowRight class="size-3.5 text-muted-foreground" />
		<div>
			<div class="text-2xl leading-7 font-semibold tracking-tight tabular-nums">{final}</div>
			<div class="text-[11px] font-medium text-foreground">Deliverable</div>
		</div>
	</div>
	<div class="flex flex-wrap gap-x-3 gap-y-1 border-t px-3 py-2 text-[11px] text-muted-foreground">
		{#if missingExcluded}<span><span class="font-medium text-amber-700 tabular-nums">{missingExcluded}</span> excluded for missing data</span>{/if}
		{#if result.nonEmployeesExcluded}<span><span class="font-medium text-foreground tabular-nums">{result.nonEmployeesExcluded}</span> contractors/interns excluded</span>{/if}
		{#if dirty}
			<span class={cn('ml-auto font-medium tabular-nums', delta > 0 ? 'text-emerald-700' : delta < 0 ? 'text-red-700' : '')}>
				{delta === 0 ? 'No change vs. saved' : `${delta > 0 ? '+' : ''}${delta} vs. saved (${savedSize})`}
			</span>
		{/if}
		{#if !missingExcluded && !result.nonEmployeesExcluded && !dirty}<span>Counts update instantly as you edit.</span>{/if}
	</div>
</div>
