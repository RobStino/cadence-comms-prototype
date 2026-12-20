<script lang="ts">
	import Building2 from 'lucide-svelte/icons/building-2';
	import UserRound from 'lucide-svelte/icons/user-round';
	import ShieldCheck from 'lucide-svelte/icons/shield-check';
	import Inbox from 'lucide-svelte/icons/inbox';
	import Reply from 'lucide-svelte/icons/reply';
	import BellOff from 'lucide-svelte/icons/bell-off';
	import UserCog from 'lucide-svelte/icons/user-cog';
	import type { ReplyRouting } from '$lib/types';
	import { Avatar } from '$lib/components/ui/avatar';
	import OrgLogo from './org-logo.svelte';
	import { CURRENT_USER_ID } from '$lib/data/clock';
	import { getEmployee, LEADERS, SENDER_LEADERS } from '$lib/data/employees';
	import { REPLY_ROUTING_LABELS } from '$lib/data/meta';
	import { formatDateTime } from '$lib/data/dates';
	import { cn } from '$lib/utils';
	import { composer } from './composer.svelte';

	const d = $derived(composer.draft!);
	const s = $derived(d.sender);
	const leader = $derived(composer.leader);
	const preparer = $derived(getEmployee(s.preparedById) ?? getEmployee(CURRENT_USER_ID));

	const leaders = [...SENDER_LEADERS].sort((a, b) => (a.level === 'Executive' ? 0 : 1) - (b.level === 'Executive' ? 0 : 1) || a.name.localeCompare(b.name));
	const approverOptions = [LEADERS.chiefOfStaff, LEADERS.cpo, LEADERS.commsManager, LEADERS.generalCounsel, LEADERS.cfo]
		.map((id) => getEmployee(id)!)
		.filter(Boolean);

	function setType(t: 'organization' | 'leader_via_app') {
		s.type = t;
		if (t === 'leader_via_app') {
			if (!s.leaderId) s.leaderId = LEADERS.ceo;
			if (s.replyRouting === 'shared_mailbox') s.replyRouting = 'leader';
		} else {
			s.leaderId = null;
			if (s.replyRouting === 'leader' || s.replyRouting === 'assistant') s.replyRouting = 'shared_mailbox';
		}
	}

	const approval = $derived.by(() => {
		const done = d.approvals.find((a) => a.status === 'approved' && (a.role === 'approver' || a.role === 'verifier'));
		const person = getEmployee(done?.approverId ?? s.approvedById);
		if (done) return { person, state: `Approved ${formatDateTime(done.at ?? '')}`, tone: 'text-emerald-700' };
		if (composer.tier && composer.tier.tier < 2) return { person: preparer, state: 'Not required (Tier 1)', tone: 'text-muted-foreground' };
		if (d.status === 'in_review') return { person, state: 'Review pending', tone: 'text-amber-700' };
		return { person, state: 'Sign-off at send time', tone: 'text-muted-foreground' };
	});

	const routes = $derived<{ k: ReplyRouting; icon: typeof Inbox; sub: string; disabled: boolean }[]>([
		{ k: 'shared_mailbox', icon: Inbox, sub: 'comms@northstarlabs.com', disabled: false },
		{ k: 'assistant', icon: UserCog, sub: leader ? composer.assistantFor(leader.id).email : 'Needs a leader sender', disabled: !leader },
		{ k: 'leader', icon: Reply, sub: leader ? leader.email : 'Needs a leader sender', disabled: !leader },
		{ k: 'no_reply', icon: BellOff, sub: 'Auto-response to anyone who replies', disabled: false }
	]);

	const shortTitle = (t: string) => t.replace('Chief Executive Officer', 'CEO').replace('Chief Financial Officer', 'CFO').replace('Chief People Officer', 'CPO');
</script>

<div class="space-y-4">
	<!-- Mode -->
	<div class="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Sender">
		{#each [{ k: 'organization', label: 'Organization', sub: 'Northstar Comms', icon: Building2 }, { k: 'leader_via_app', label: 'Leader via the app', sub: 'On behalf of a named leader', icon: UserRound }] as o (o.k)}
			<button
				type="button"
				role="radio"
				aria-checked={s.type === o.k}
				class={cn(
					'flex items-start gap-2.5 rounded-lg border p-2.5 text-left transition-colors',
					s.type === o.k ? 'border-foreground/30 bg-background shadow-xs ring-1 ring-foreground/10' : 'bg-surface text-muted-foreground hover:bg-accent'
				)}
				onclick={() => setType(o.k as 'organization' | 'leader_via_app')}
			>
				<o.icon class="mt-px size-4 shrink-0" />
				<span class="min-w-0">
					<span class="block text-[13px] font-medium text-foreground">{o.label}</span>
					<span class="block truncate text-[11px]">{o.sub}</span>
				</span>
			</button>
		{/each}
	</div>

	{#if s.type === 'leader_via_app'}
		<div class="flex flex-col gap-1.5 sm:flex-row sm:items-center">
			<label for="leader-select" class="text-xs font-medium text-muted-foreground sm:w-28">Leader</label>
			<select
				id="leader-select"
				class="h-8 flex-1 rounded-md border bg-background px-2 text-[13px] shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
				bind:value={s.leaderId}
			>
				{#each leaders as l (l.id)}
					<option value={l.id}>{l.name} — {l.title}</option>
				{/each}
			</select>
		</div>
	{/if}

	<!-- Honest attribution preview -->
	<div class="rounded-lg border bg-surface p-3">
		<div class="mb-2 text-[11px] font-medium text-muted-foreground uppercase">Recipients will see</div>
		<div class="flex items-center gap-2.5">
			{#if leader}
				<Avatar name={leader.name} size="lg" />
			{:else}
				<OrgLogo class="size-10" />
			{/if}
			<div class="min-w-0">
				<div class="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold">
					{leader ? leader.name : s.organizationName}
					<span class="rounded bg-zinc-200 px-1 text-[9px] font-bold tracking-wide text-zinc-600">APP</span>
				</div>
				<div class="text-xs text-muted-foreground">
					{#if leader}Sent by Cadence on behalf of {leader.name} · {shortTitle(leader.title)}{:else}Sent by {s.organizationName} via Cadence{/if}
				</div>
			</div>
		</div>
		<p class="mt-2 flex items-start gap-1.5 text-[11px] text-muted-foreground">
			<ShieldCheck class="mt-px size-3 shrink-0" /> Always labelled as sent through the app — Cadence never impersonates an individual’s own account.
			{#if leader}<span class="font-medium text-red-700">Tier 5: {leader.firstName} confirms from their own device.</span>{/if}
		</p>
	</div>

	<!-- Role chips -->
	<div class="grid gap-2 sm:grid-cols-3">
		<div class="rounded-lg border px-2.5 py-2">
			<div class="text-[11px] text-muted-foreground">Prepared by</div>
			<div class="mt-1 flex items-center gap-1.5 text-xs font-medium">{#if preparer}<Avatar name={preparer.name} size="xs" />{preparer.name}{/if}</div>
		</div>
		<div class="rounded-lg border px-2.5 py-2">
			<div class="flex items-center justify-between text-[11px] text-muted-foreground">
				Approved by
				<select class="max-w-24 truncate bg-transparent text-[11px] outline-none" bind:value={s.approvedById} aria-label="Approver">
					<option value={null}>Auto</option>
					{#each approverOptions as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
				</select>
			</div>
			<div class="mt-1 flex items-center gap-1.5 text-xs font-medium">
				{#if approval.person}<Avatar name={approval.person.name} size="xs" />{approval.person.name}{/if}
			</div>
			<div class={cn('text-[11px]', approval.tone)}>{approval.state}</div>
		</div>
		<div class="rounded-lg border px-2.5 py-2">
			<div class="text-[11px] text-muted-foreground">Sent from</div>
			<div class="mt-1 flex items-center gap-1.5 text-xs font-medium">
				{#if leader}<Avatar name={leader.name} size="xs" />{leader.name} <span class="font-normal text-muted-foreground">via app</span>{:else}<OrgLogo class="size-5 rounded-md" />{s.organizationName}{/if}
			</div>
		</div>
	</div>

	<!-- Reply routing -->
	<fieldset>
		<legend class="mb-1.5 text-xs font-medium text-muted-foreground">Reply routing</legend>
		<div class="grid gap-1.5 sm:grid-cols-2">
			{#each routes as r (r.k)}
				<button
					type="button"
					disabled={r.disabled}
					aria-pressed={s.replyRouting === r.k}
					class={cn(
						'flex items-start gap-2 rounded-lg border px-2.5 py-2 text-left disabled:cursor-not-allowed disabled:opacity-50',
						s.replyRouting === r.k ? 'border-foreground/30 bg-background shadow-xs ring-1 ring-foreground/10' : 'bg-surface hover:bg-accent'
					)}
					onclick={() => (s.replyRouting = r.k)}
				>
					<r.icon class="mt-px size-3.5 shrink-0 text-muted-foreground" />
					<span class="min-w-0">
						<span class="block text-xs font-medium">{REPLY_ROUTING_LABELS[r.k].replace('Leader’s assistant', 'Executive assistant')}</span>
						<span class="block truncate text-[11px] text-muted-foreground">{r.sub}</span>
					</span>
				</button>
			{/each}
		</div>
		{#if s.replyRouting === 'no_reply'}
			<label class="mt-2 block">
				<span class="text-[11px] font-medium text-muted-foreground">Auto-response note</span>
				<textarea
					class="mt-1 block min-h-16 w-full rounded-md border bg-background px-2.5 py-1.5 text-[13px] shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
					placeholder="e.g. This mailbox isn’t monitored. For help, post in #it-help."
					bind:value={s.autoResponse}
				></textarea>
			</label>
		{/if}
	</fieldset>
</div>
