<script lang="ts">
	import Search from 'lucide-svelte/icons/search';
	import ChevronLeft from 'lucide-svelte/icons/chevron-left';
	import ChevronRight from 'lucide-svelte/icons/chevron-right';
	import Info from 'lucide-svelte/icons/info';
	import Check from 'lucide-svelte/icons/check';
	import type { Audience, AudienceResult, AudienceRuleGroup, Employee } from '$lib/types';
	import { explainMatch } from '$lib/data/audience-engine';
	import { employeeById, getEmployee, isNonEmployee } from '$lib/data/employees';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { Avatar } from '$lib/components/ui/avatar';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as Popover from '$lib/components/ui/popover';
	import ChannelChips from './channel-chips.svelte';

	let { audience, result }: { audience: Audience; result: AudienceResult } = $props();

	const PAGE = 25;
	let q = $state('');
	let page = $state(0);

	const people = $derived(result.recipientIds.map((id) => employeeById.get(id)!).filter(Boolean));
	const filtered = $derived.by(() => {
		const s = q.trim().toLowerCase();
		if (!s) return people;
		return people.filter((e) => `${e.name} ${e.title} ${e.department} ${e.team} ${e.location ?? 'missing'}`.toLowerCase().includes(s));
	});
	const pages = $derived(Math.max(1, Math.ceil(filtered.length / PAGE)));
	const rows = $derived(filtered.slice(page * PAGE, page * PAGE + PAGE));
	$effect(() => {
		if (page > pages - 1) page = pages - 1;
	});

	const missingIds = $derived(new Set(result.missingData.map((m) => m.employeeId)));

	/** Membership sets for combined-audience explanations. */
	const comboSets = $derived.by(() => {
		const c = audience.combination;
		if (audience.kind !== 'combined' || !c) return null;
		const setOf = (id: string) => new Set(audienceStore.result(id)?.matchedIds ?? []);
		const ruleSet = (rules: AudienceRuleGroup) =>
			new Set(
				audienceStore.evaluateDraft({ ...audienceStore.blank(), id: 'preview_tmp', rules: $state.snapshot(rules) as AudienceRuleGroup, includeNonEmployees: true })
					.matchedIds
			);
		return {
			base: { name: audienceStore.get(c.baseAudienceId)?.name ?? 'base', set: setOf(c.baseAudienceId) },
			steps: c.steps.map((s) =>
				s.source.type === 'audience'
					? { op: s.op, name: audienceStore.get(s.source.audienceId)?.name ?? 'audience', set: setOf(s.source.audienceId) }
					: { op: s.op, name: s.source.label, set: ruleSet(s.source.rules) }
			)
		};
	});

	function why(e: Employee): string[] {
		const out: string[] = [];
		if (audience.kind === 'static') out.push('Hand-picked member of this static list');
		else if (audience.kind === 'dynamic' && audience.rules) {
			const r = explainMatch(e, audience.rules);
			if (!audience.rules.children.length) out.push('No rules — everyone in the directory');
			out.push(...r);
			if (audience.rules.children.some((c) => c.kind === 'group' && c.negate)) out.push('Not caught by any NOT group');
		} else if (comboSets) {
			if (comboSets.base.set.has(e.id)) out.push(`In base audience “${comboSets.base.name}”`);
			for (const s of comboSets.steps) {
				const inSet = s.set.has(e.id);
				if (s.op === 'union' && inSet) out.push(`Added via “${s.name}”`);
				if (s.op === 'intersect') out.push(`Also in “${s.name}”`);
				if (s.op === 'exclude') out.push(`Not in “${s.name}”`);
			}
		}
		if (missingIds.has(e.id)) out.push('Included despite missing HRIS data (your choice)');
		if (isNonEmployee(e)) out.push(`${e.employmentType} — non-employees included`);
		if (!out.length) out.push('Matches the audience definition');
		return out;
	}
</script>

<div class="rounded-lg border bg-background">
	<div class="flex flex-wrap items-center gap-2 border-b px-3 py-2">
		<div class="mr-auto">
			<div class="text-xs font-medium">Preview members</div>
			<div class="text-[11px] text-muted-foreground tabular-nums">{filtered.length} of {people.length} deliverable recipients</div>
		</div>
		<div class="relative w-full sm:w-64">
			<Search class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
			<Input
				value={q}
				oninput={(e) => {
					q = (e.currentTarget as HTMLInputElement).value;
					page = 0;
				}}
				placeholder="Search members…"
				class="pl-7"
			/>
		</div>
	</div>
	<div class="overflow-x-auto scrollbar-thin">
		<table class="w-full min-w-[820px] text-[13px]">
			<thead class="bg-surface text-left text-[11px] text-muted-foreground">
				<tr class="border-b">
					<th class="px-3 py-2 font-medium">Name</th>
					<th class="px-2 py-2 font-medium">Department</th>
					<th class="px-2 py-2 font-medium">Location</th>
					<th class="px-2 py-2 font-medium">Manager</th>
					<th class="px-2 py-2 font-medium">Channels</th>
					<th class="px-3 py-2 text-right font-medium">Why they match</th>
				</tr>
			</thead>
			<tbody class="divide-y">
				{#each rows as e (e.id)}
					{const reasons = $derived(why(e))}
					<tr class="hover:bg-surface">
						<td class="px-3 py-1.5">
							<div class="flex items-center gap-2">
								<Avatar name={e.name} size="sm" />
								<div class="min-w-0">
									<div class="flex items-center gap-1.5 truncate font-medium">
										{e.name}
										{#if isNonEmployee(e)}<Badge variant="muted">{e.employmentType}</Badge>{/if}
									</div>
									<div class="max-w-[220px] truncate text-[11px] text-muted-foreground">{e.title}</div>
								</div>
							</div>
						</td>
						<td class="px-2 py-1.5 text-xs">{e.department}<div class="text-[11px] text-muted-foreground">{e.team}</div></td>
						<td class="px-2 py-1.5 text-xs">
							{#if e.location}{e.location}{:else}<Badge variant="warning">Missing</Badge>{/if}
						</td>
						<td class="px-2 py-1.5 text-xs text-muted-foreground">{getEmployee(e.managerId)?.name ?? '—'}</td>
						<td class="px-2 py-1.5"><ChannelChips employee={e} /></td>
						<td class="px-3 py-1.5 text-right">
							<Popover.Root>
								<Popover.Trigger
									class="inline-flex max-w-[200px] items-center gap-1 rounded-md border bg-background px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none"
								>
									<Info class="size-3 shrink-0" />
									<span class="truncate">{reasons[0]}</span>
									{#if reasons.length > 1}<span class="shrink-0 tabular-nums">+{reasons.length - 1}</span>{/if}
								</Popover.Trigger>
								<Popover.Content align="end" class="w-72">
									<div class="mb-1.5 text-xs font-medium">Why {e.firstName} matches</div>
									<ul class="space-y-1">
										{#each reasons as r (r)}
											<li class="flex items-start gap-1.5 text-xs">
												<Check class="mt-0.5 size-3 shrink-0 text-emerald-600" />
												<span>{r}</span>
											</li>
										{/each}
									</ul>
								</Popover.Content>
							</Popover.Root>
						</td>
					</tr>
				{:else}
					<tr><td colspan="6" class="px-3 py-8 text-center text-xs text-muted-foreground">No members match.</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
	<div class="flex items-center justify-between gap-2 border-t px-3 py-2 text-[11px] text-muted-foreground">
		<span class="tabular-nums">
			{filtered.length ? page * PAGE + 1 : 0}–{Math.min(filtered.length, (page + 1) * PAGE)} of {filtered.length}
		</span>
		<div class="flex items-center gap-1">
			<Button variant="outline" size="icon-xs" disabled={page === 0} onclick={() => page--} aria-label="Previous page"><ChevronLeft /></Button>
			<span class="px-1 tabular-nums">Page {page + 1} / {pages}</span>
			<Button variant="outline" size="icon-xs" disabled={page >= pages - 1} onclick={() => page++} aria-label="Next page"><ChevronRight /></Button>
		</div>
	</div>
</div>
