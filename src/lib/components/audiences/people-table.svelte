<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Employee } from '$lib/types';
	import { getEmployee } from '$lib/data/employees';
	import { Avatar } from '$lib/components/ui/avatar';
	import { Badge } from '$lib/components/ui/badge';

	/** Compact people table used by inspect dialogs. */
	let { people, extra, extraLabel }: { people: Employee[]; extra?: Snippet<[Employee]>; extraLabel?: string } = $props();
</script>

<div class="max-h-[60dvh] overflow-auto rounded-lg border scrollbar-thin">
	<table class="w-full min-w-[620px] text-[13px]">
		<thead class="sticky top-0 bg-surface text-left text-[11px] text-muted-foreground">
			<tr class="border-b">
				<th class="px-3 py-2 font-medium">Name</th>
				<th class="px-2 py-2 font-medium">Department</th>
				<th class="px-2 py-2 font-medium">Location</th>
				<th class="px-2 py-2 font-medium">Manager</th>
				{#if extra}<th class="px-3 py-2 font-medium">{extraLabel}</th>{/if}
			</tr>
		</thead>
		<tbody class="divide-y">
			{#each people as e (e.id)}
				<tr class="hover:bg-surface">
					<td class="px-3 py-1.5">
						<div class="flex items-center gap-2">
							<Avatar name={e.name} size="sm" />
							<div class="min-w-0">
								<div class="truncate font-medium">{e.name}</div>
								<div class="truncate text-[11px] text-muted-foreground">{e.title}</div>
							</div>
						</div>
					</td>
					<td class="px-2 py-1.5 text-xs">{e.department}</td>
					<td class="px-2 py-1.5 text-xs">
						{#if e.location}{e.location}{:else}<Badge variant="warning">Missing</Badge>{/if}
					</td>
					<td class="px-2 py-1.5 text-xs text-muted-foreground">{getEmployee(e.managerId)?.name ?? '—'}</td>
					{#if extra}<td class="px-3 py-1.5 text-xs">{@render extra(e)}</td>{/if}
				</tr>
			{/each}
		</tbody>
	</table>
</div>
