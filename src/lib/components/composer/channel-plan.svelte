<script lang="ts">
	import Hash from 'lucide-svelte/icons/hash';
	import UsersRound from 'lucide-svelte/icons/users-round';
	import Mail from 'lucide-svelte/icons/mail';
	import type { ChannelKey } from '$lib/types';
	import { Switch } from '$lib/components/ui/switch';
	import { CHANNEL_LABELS } from '$lib/data/meta';
	import { cn } from '$lib/utils';
	import { composer } from './composer.svelte';

	const META = {
		slack: { icon: Hash, tone: 'bg-[#4A154B]/10 text-[#4A154B]' },
		teams: { icon: UsersRound, tone: 'bg-[#5059C9]/12 text-[#3d44a8]' },
		email: { icon: Mail, tone: 'bg-sky-500/10 text-sky-700' }
	} as const;
	const keys: ChannelKey[] = ['slack', 'teams', 'email'];

	const plan = $derived(composer.draft!.channelPlan);
	const cov = $derived(composer.coverage);
	const reach = $derived(composer.result?.channels);

	type Rule = 'fallback' | 'best' | 'none';
	const rule = $derived<Rule>(plan.strategy === 'best' ? 'best' : plan.emailFallback ? 'fallback' : 'none');
	function setRule(v: Rule) {
		plan.strategy = v === 'best' ? 'best' : 'all';
		plan.emailFallback = v !== 'none';
	}
	const reachable = (k: ChannelKey) => (reach ? reach[k].reachable : 0);
</script>

<div class="space-y-3">
	<div class="grid gap-2 sm:grid-cols-3">
		{#each keys as k (k)}
			{const Icon = $derived(META[k].icon)}
			<label
				class={cn(
					'flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 transition-colors',
					plan[k] ? 'border-foreground/20 bg-background shadow-xs' : 'bg-surface text-muted-foreground'
				)}
			>
				<span class={cn('inline-flex size-7 items-center justify-center rounded-md', plan[k] ? META[k].tone : 'bg-muted')}><Icon class="size-3.5" /></span>
				<span class="min-w-0 flex-1">
					<span class="block text-[13px] font-medium text-foreground">{CHANNEL_LABELS[k] === 'Teams' ? 'Microsoft Teams' : CHANNEL_LABELS[k]}</span>
					<span class="block text-[11px] tabular-nums">{reachable(k)} of {cov.total} reachable</span>
				</span>
				<Switch bind:checked={plan[k]} aria-label={`Deliver via ${CHANNEL_LABELS[k]}`} />
			</label>
		{/each}
	</div>

	<div class="flex flex-col gap-1.5 sm:flex-row sm:items-center">
		<label for="fallback-rule" class="text-xs font-medium text-muted-foreground sm:w-28">Fallback rule</label>
		<select
			id="fallback-rule"
			class="h-8 flex-1 rounded-md border bg-background px-2 text-[13px] shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
			value={rule}
			onchange={(e) => setRule(e.currentTarget.value as Rule)}
		>
			<option value="fallback">Fall back to Email for unreachable Slack/Teams users</option>
			<option value="best">One best channel per person (chat first, email fallback)</option>
			<option value="none">No fallback — skip people unreachable on chosen channels</option>
		</select>
	</div>

	<div class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-surface px-2.5 py-1.5 text-[11px] text-muted-foreground">
		<span><span class="font-semibold text-foreground tabular-nums">{cov.delivered}</span> of {cov.total} will receive it</span>
		{#if cov.fallback}<span>{cov.fallback} via email fallback</span>{/if}
		{#if cov.teamsMobileOnly}<span>{cov.teamsMobileOnly} on Teams mobile only</span>{/if}
		{#if cov.unreached}<span class="font-medium text-red-600">{cov.unreached} unreachable</span>{/if}
	</div>
</div>
