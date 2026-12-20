<script lang="ts">
	import ShieldCheck from 'lucide-svelte/icons/shield-check';
	import type { AudienceResult, Suppression } from '$lib/types';
	import { SUPPRESSION_LABELS } from '$lib/data/audience-engine';
	import { employeeById } from '$lib/data/employees';
	import { Switch } from '$lib/components/ui/switch';
	import { Avatar } from '$lib/components/ui/avatar';
	import { Badge } from '$lib/components/ui/badge';

	let { result }: { result: AudienceResult } = $props();
	let inspect = $state(false);

	type S = Exclude<Suppression, 'none'>;
	const RULES: { key: S; why: string }[] = [
		{ key: 'leave_of_absence', why: 'People on leave aren’t contacted until they return.' },
		{ key: 'notice_period', why: 'Departing employees only receive HR/payroll notices.' },
		{ key: 'legal_hold', why: 'Legal has frozen non-essential comms to these people.' }
	];
</script>

<div class="rounded-lg border bg-background">
	<div class="flex items-center justify-between gap-2 border-b px-3 py-2">
		<span class="flex items-center gap-1.5 text-xs font-medium"><ShieldCheck class="size-3.5 text-emerald-600" /> Global suppressions</span>
		<Badge variant="success">Automatically applied</Badge>
	</div>
	<ul class="divide-y">
		{#each RULES as r (r.key)}
			<li class="flex items-start gap-2 px-3 py-2">
				<div class="min-w-0 flex-1">
					<div class="text-xs font-medium">{SUPPRESSION_LABELS[r.key]}</div>
					<div class="text-[11px] text-muted-foreground">{r.why}</div>
				</div>
				<span class="text-sm font-semibold tabular-nums {result.suppressionCounts[r.key] ? '' : 'text-muted-foreground/60'}">
					{result.suppressionCounts[r.key]}
				</span>
			</li>
		{/each}
	</ul>
	<label class="flex cursor-pointer items-center justify-between gap-2 border-t px-3 py-2 text-xs">
		<span>Inspect suppressed <span class="text-muted-foreground tabular-nums">({result.suppressed.length})</span></span>
		<Switch bind:checked={inspect} disabled={!result.suppressed.length} />
	</label>
	{#if inspect && result.suppressed.length}
		<ul class="max-h-60 divide-y overflow-y-auto border-t scrollbar-thin">
			{#each result.suppressed as s (s.employeeId)}
				{const e = $derived(employeeById.get(s.employeeId))}
				{#if e}
					<li class="flex items-center gap-2 px-3 py-1.5">
						<Avatar name={e.name} size="sm" />
						<div class="min-w-0 flex-1">
							<div class="truncate text-xs font-medium">{e.name}</div>
							<div class="truncate text-[11px] text-muted-foreground">{e.title}</div>
						</div>
						<Badge variant="warning">{SUPPRESSION_LABELS[s.suppression]}</Badge>
					</li>
				{/if}
			{/each}
		</ul>
	{/if}
</div>
