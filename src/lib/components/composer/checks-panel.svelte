<script lang="ts">
	import CircleCheck from 'lucide-svelte/icons/circle-check';
	import CircleX from 'lucide-svelte/icons/circle-x';
	import TriangleAlert from 'lucide-svelte/icons/triangle-alert';
	import Info from 'lucide-svelte/icons/info';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import FlaskConical from 'lucide-svelte/icons/flask-conical';
	import Hash from 'lucide-svelte/icons/hash';
	import UsersRound from 'lucide-svelte/icons/users-round';
	import Mail from 'lucide-svelte/icons/mail';
	import { Button } from '$lib/components/ui/button';
	import { cn } from '$lib/utils';
	import { composer, type CheckStatus, type PreSendCheck } from './composer.svelte';

	const ICON = { pass: CircleCheck, fail: CircleX, warn: TriangleAlert, info: Info };
	const TONE: Record<CheckStatus, string> = { pass: 'text-emerald-600', fail: 'text-red-600', warn: 'text-amber-600', info: 'text-sky-600' };
	const ORDER: Record<CheckStatus, number> = { fail: 0, warn: 1, info: 2, pass: 3 };
	const GROUPS: PreSendCheck['group'][] = ['Content', 'Links', 'Audience', 'Timing', 'Sender'];

	const grouped = $derived(
		GROUPS.map((g) => ({ g, items: composer.checks.filter((c) => c.group === g).sort((a, b) => ORDER[a.status] - ORDER[b.status]) })).filter((x) => x.items.length)
	);
	const passCount = $derived(composer.checks.filter((c) => c.status === 'pass').length);

	function jump(c: PreSendCheck) {
		if (c.blockId) composer.jumpTo(c.blockId, c.field);
		else if (c.section) composer.jumpToSection(c.section);
	}
</script>

<div class="space-y-3">
	<div class="grid grid-cols-3 gap-2">
		<div class="rounded-lg border px-2.5 py-2"><div class="text-[11px] text-muted-foreground">Blocking</div><div class={cn('text-lg font-semibold tabular-nums', composer.failCount ? 'text-red-600' : 'text-foreground')}>{composer.failCount}</div></div>
		<div class="rounded-lg border px-2.5 py-2"><div class="text-[11px] text-muted-foreground">Warnings</div><div class={cn('text-lg font-semibold tabular-nums', composer.warnCount ? 'text-amber-600' : 'text-foreground')}>{composer.warnCount}</div></div>
		<div class="rounded-lg border px-2.5 py-2"><div class="text-[11px] text-muted-foreground">Passed</div><div class="text-lg font-semibold text-emerald-600 tabular-nums">{passCount}</div></div>
	</div>

	{#each grouped as { g, items } (g)}
		<div class="rounded-xl border bg-card">
			<div class="border-b px-3 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{g}</div>
			<ul class="divide-y">
				{#each items as c (c.id)}
					{const Icon = $derived(ICON[c.status])}
					{const canJump = $derived(!!(c.blockId || c.section) && c.status !== 'pass')}
					<li class="flex items-start gap-2 px-3 py-2">
						<Icon class={cn('mt-px size-4 shrink-0', TONE[c.status])} />
						<div class="min-w-0 flex-1">
							<div class="text-[13px] break-words">{c.title}</div>
							{#if c.detail}<div class="text-[11px] text-muted-foreground">{c.detail}</div>{/if}
						</div>
						{#if canJump}
							<button type="button" class="inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-medium text-brand hover:bg-brand/10" onclick={() => jump(c)}>
								{c.field === 'alt' ? 'Add alt text' : 'Fix'} <ArrowRight class="size-3" />
							</button>
						{/if}
					</li>
				{/each}
			</ul>
		</div>
	{/each}

	<div class="rounded-xl border bg-card p-3">
		<div class="flex items-center gap-2 text-[13px] font-semibold"><FlaskConical class="size-4 text-muted-foreground" /> Send test to myself</div>
		<p class="mt-0.5 text-xs text-muted-foreground">Delivers the current version, personalised as {composer.persona.name}, only to you.</p>
		<div class="mt-2.5 grid grid-cols-3 gap-1.5">
			<Button variant="outline" size="sm" onclick={() => composer.testSend('slack')}><Hash /> Slack</Button>
			<Button variant="outline" size="sm" onclick={() => composer.testSend('teams')}><UsersRound /> Teams</Button>
			<Button variant="outline" size="sm" onclick={() => composer.testSend('email')}><Mail /> Email</Button>
		</div>
	</div>
</div>
