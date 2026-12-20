<script lang="ts">
	import ChevronRight from 'lucide-svelte/icons/chevron-right';
	import AlertTriangle from 'lucide-svelte/icons/triangle-alert';
	import type { AudienceResult, ChannelKey, Employee } from '$lib/types';
	import { employeeById } from '$lib/data/employees';
	import { Avatar } from '$lib/components/ui/avatar';
	import { cn, pct } from '$lib/utils';

	let { result }: { result: AudienceResult } = $props();

	let expanded = $state(false);
	const total = $derived(result.recipientIds.length);
	const ch = $derived(result.channels);

	const rows = $derived([
		{ key: 'slack' as const, label: 'Slack', n: ch.slack.reachable, bar: 'bg-[#611f69]', note: '' },
		{
			key: 'teams' as const,
			label: 'Microsoft Teams',
			n: ch.teams.reachable,
			bar: 'bg-[#5059C9]',
			note: ch.teams.mobileOnly ? `${ch.teams.mobileOnly} mobile-only` : ''
		},
		{ key: 'email' as const, label: 'Email', n: ch.email.reachable, bar: 'bg-sky-500', note: '' }
	]);

	const nowhere = $derived(
		result.recipientIds.filter((id) => {
			const c = employeeById.get(id)?.channels;
			return c && !c.slack.reachable && !c.teams.reachable && !c.email.reachable;
		}).length
	);

	function fallbackFor(e: Employee, from: ChannelKey): string {
		const c = e.channels;
		if (from === 'slack' && c.teams.reachable) return 'Teams';
		if (from === 'teams' && c.slack.reachable) return 'Slack';
		if (from !== 'email' && c.email.reachable) return 'Email';
		if (from === 'email' && (c.slack.reachable || c.teams.reachable)) return c.slack.reachable ? 'Slack' : 'Teams';
		return 'None';
	}

	const reasons = $derived.by(() => {
		const out: {
			channel: ChannelKey;
			reason: string;
			people: Employee[];
			fallback: Map<string, number>;
		}[] = [];
		const add = (channel: ChannelKey, list: { employeeId: string; reason: string }[]) => {
			const by = new Map<string, Employee[]>();
			for (const u of list) {
				const e = employeeById.get(u.employeeId);
				if (!e) continue;
				by.set(u.reason, [...(by.get(u.reason) ?? []), e]);
			}
			for (const [reason, people] of by) {
				const fallback = new Map<string, number>();
				for (const e of people) {
					const f = fallbackFor(e, channel);
					fallback.set(f, (fallback.get(f) ?? 0) + 1);
				}
				out.push({ channel, reason, people, fallback });
			}
		};
		add('slack', ch.slack.unreachable);
		add('teams', ch.teams.unreachable);
		add('email', ch.email.unreachable);
		return out.sort((a, b) => b.people.length - a.people.length);
	});

	const CH_LABEL: Record<ChannelKey, string> = { slack: 'Slack', teams: 'Teams', email: 'Email' };
</script>

<div class="rounded-lg border bg-background">
	<div class="flex items-center justify-between border-b px-3 py-2">
		<span class="text-xs font-medium">Channel reachability</span>
		<span class="text-[11px] text-muted-foreground tabular-nums">{ch.anyChat} of {total} on chat</span>
	</div>
	<div class="space-y-2.5 px-3 py-3">
		{#each rows as r (r.key)}
			<div>
				<div class="mb-1 flex items-baseline justify-between gap-2 text-xs">
					<span class="font-medium">{r.label}</span>
					<span class="text-muted-foreground tabular-nums">
						{#if r.note}<span class="mr-1.5 text-[11px]">{r.note}</span>{/if}
						<span class="font-medium text-foreground">{r.n}</span> · {pct(r.n, total)}
					</span>
				</div>
				<div class="h-1.5 overflow-hidden rounded-full bg-muted">
					<div class={cn('h-full rounded-full transition-[width] duration-300', r.bar)} style:width={pct(r.n, total)}></div>
				</div>
			</div>
		{/each}
		{#if nowhere}
			<div class="flex items-center gap-1.5 rounded-md bg-red-50 px-2 py-1.5 text-[11px] text-red-700">
				<AlertTriangle class="size-3.5" /> {nowhere} {nowhere === 1 ? 'person is' : 'people are'} unreachable on every channel
			</div>
		{/if}
	</div>

	<button
		type="button"
		class="flex w-full items-center gap-1.5 border-t px-3 py-2 text-left text-xs font-medium hover:bg-surface focus-visible:bg-accent focus-visible:outline-none"
		aria-expanded={expanded}
		onclick={() => (expanded = !expanded)}
	>
		<ChevronRight class={cn('size-3.5 text-muted-foreground transition-transform', expanded && 'rotate-90')} />
		Unreachable & fallback reasons
		<span class="ml-auto text-[11px] font-normal text-muted-foreground">{reasons.length} groups</span>
	</button>
	{#if expanded}
		<ul class="divide-y border-t">
			{#each reasons as g (g.channel + g.reason)}
				<li class="px-3 py-2.5">
					<div class="flex items-start justify-between gap-2">
						<div class="min-w-0">
							<div class="text-xs font-medium">
								<span class="mr-1 rounded border px-1 py-px text-[10px] font-semibold text-muted-foreground uppercase">{CH_LABEL[g.channel]}</span>
								{g.reason}
							</div>
							<div class="mt-1 flex flex-wrap gap-x-2 text-[11px] text-muted-foreground">
								{#each [...g.fallback] as [via, count] (via)}
									<span class={via === 'None' ? 'font-medium text-red-700' : ''}>
										{via === 'None' ? 'No fallback' : `Falls back to ${via}`} · {count}
									</span>
								{/each}
							</div>
						</div>
						<span class="shrink-0 text-xs font-semibold tabular-nums">{g.people.length}</span>
					</div>
					<div class="mt-1.5 flex items-center gap-1">
						{#each g.people.slice(0, 5) as e (e.id)}
							<span title={`${e.name} · ${e.title}`}><Avatar name={e.name} size="xs" /></span>
						{/each}
						<span class="ml-1 truncate text-[11px] text-muted-foreground">
							{g.people.slice(0, 2).map((e) => e.name).join(', ')}{g.people.length > 2 ? ` +${g.people.length - 2} more` : ''}
						</span>
					</div>
				</li>
			{:else}
				<li class="px-3 py-3 text-xs text-muted-foreground">Everyone is reachable on every channel.</li>
			{/each}
		</ul>
	{/if}
</div>
