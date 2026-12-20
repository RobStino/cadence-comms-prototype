<script lang="ts">
	import AlertTriangle from 'lucide-svelte/icons/triangle-alert';
	import Search from 'lucide-svelte/icons/search';
	import type { Audience, AudienceResult } from '$lib/types';
	import { employeeById } from '$lib/data/employees';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import * as Dialog from '$lib/components/ui/dialog';
	import PeopleTable from './people-table.svelte';
	import { FIELD_LABEL } from './shared';
	import { cn } from '$lib/utils';

	let { audience, result }: { audience: Audience; result: AudienceResult } = $props();

	let open = $state(false);
	const n = $derived(result.missingData.length);
	const fields = $derived([...new Set(result.missingData.flatMap((m) => m.missingFields))].map((f) => FIELD_LABEL[f] ?? f));
	const fieldText = $derived(fields.length > 1 ? `${fields.slice(0, -1).join(', ')} or ${fields.at(-1)}` : fields[0]);
	const people = $derived(result.missingData.map((m) => employeeById.get(m.employeeId)!).filter(Boolean));
	const fieldsById = $derived(new Map(result.missingData.map((m) => [m.employeeId, m.missingFields])));

	const segBtn = 'h-7 px-2.5 text-xs font-medium rounded-[5px] transition-colors';
</script>

{#if n > 0}
	<div class="rounded-lg border border-amber-200 bg-amber-50/70 p-3">
		<div class="flex items-start gap-2.5">
			<AlertTriangle class="mt-0.5 size-4 shrink-0 text-amber-600" />
			<div class="min-w-0 flex-1">
				<div class="text-[13px] font-medium text-amber-950">
					{n} {n === 1 ? 'person is' : 'people are'} missing {fieldText} in Workday HRIS and {n === 1 ? 'is' : 'are'} currently
					<span class={cn('font-semibold', audience.includeMissingData ? 'text-emerald-700' : 'text-amber-800')}>
						{audience.includeMissingData ? 'included' : 'excluded'}
					</span>
				</div>
				<p class="mt-0.5 text-xs text-amber-900/80">
					Your rules can’t be evaluated for them. Fix the records in Workday, or decide explicitly whether they should receive messages sent to this audience.
				</p>
				<div class="mt-2.5 flex flex-wrap items-center gap-2">
					<Button variant="outline" size="sm" class="border-amber-300 bg-white" onclick={() => (open = true)}>
						<Search class="size-3.5" /> Inspect {n} {n === 1 ? 'person' : 'people'}
					</Button>
					<div class="inline-flex rounded-md border border-amber-300 bg-white p-0.5" role="radiogroup" aria-label="Missing-data handling">
						<button
							type="button"
							role="radio"
							aria-checked={!audience.includeMissingData}
							class={cn(segBtn, !audience.includeMissingData ? 'bg-amber-600 text-white' : 'text-amber-900 hover:bg-amber-50')}
							onclick={() => (audience.includeMissingData = false)}>Exclude</button
						>
						<button
							type="button"
							role="radio"
							aria-checked={audience.includeMissingData}
							class={cn(segBtn, audience.includeMissingData ? 'bg-emerald-600 text-white' : 'text-amber-900 hover:bg-amber-50')}
							onclick={() => (audience.includeMissingData = true)}>Include</button
						>
					</div>
				</div>
			</div>
		</div>
	</div>

	<Dialog.Root bind:open>
		<Dialog.Content class="max-w-3xl">
			<Dialog.Header>
				<Dialog.Title>{n} people missing {fieldText}</Dialog.Title>
				<Dialog.Description>
					These records in Workday HRIS are incomplete, so “{audience.name}” can’t tell whether they match. They are
					currently <strong>{audience.includeMissingData ? 'included' : 'excluded'}</strong>.
				</Dialog.Description>
			</Dialog.Header>
			<PeopleTable {people} extraLabel="Missing field">
				{#snippet extra(e)}
					{#each fieldsById.get(e.id) ?? [] as f (f)}
						<Badge variant="warning">{FIELD_LABEL[f] ?? f}</Badge>
					{/each}
				{/snippet}
			</PeopleTable>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (audience.includeMissingData = !audience.includeMissingData)}>
					{audience.includeMissingData ? 'Exclude these people' : 'Include these people'}
				</Button>
				<Dialog.Close>
					{#snippet child({ props })}
						<Button {...props}>Done</Button>
					{/snippet}
				</Dialog.Close>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
{/if}
