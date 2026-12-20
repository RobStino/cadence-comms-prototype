<script lang="ts">
	import type { Employee } from '$lib/types';
	import { cn } from '$lib/utils';

	let { employee }: { employee: Employee } = $props();
	const items = $derived([
		{ key: 'S', label: 'Slack', ok: employee.channels.slack.reachable, why: employee.channels.slack.reason, tone: 'bg-[#4A154B]/10 text-[#4A154B]' },
		{
			key: 'T',
			label: employee.channels.teams.mobileOnly ? 'Teams (mobile only)' : 'Teams',
			ok: employee.channels.teams.reachable,
			why: employee.channels.teams.reason,
			tone: 'bg-[#5059C9]/12 text-[#3d44a8]'
		},
		{ key: 'E', label: 'Email', ok: employee.channels.email.reachable, why: employee.channels.email.reason, tone: 'bg-sky-500/10 text-sky-700' }
	]);
</script>

<span class="inline-flex items-center gap-0.5">
	{#each items as c (c.key)}
		<span
			class={cn(
				'inline-flex size-5 items-center justify-center rounded text-[10px] font-semibold',
				c.ok ? c.tone : 'bg-muted text-muted-foreground/50 line-through'
			)}
			title={c.ok ? `${c.label}: reachable` : `${c.label}: ${c.why ?? 'unreachable'}`}
		>
			{c.key}
		</span>
	{/each}
</span>
