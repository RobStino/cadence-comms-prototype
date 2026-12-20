<script lang="ts">
	import Send from 'lucide-svelte/icons/send';
	import CalendarClock from 'lucide-svelte/icons/calendar-clock';
	import Check from 'lucide-svelte/icons/check';
	import CircleX from 'lucide-svelte/icons/circle-x';
	import KeyRound from 'lucide-svelte/icons/key-round';
	import Smartphone from 'lucide-svelte/icons/smartphone';
	import UserCheck from 'lucide-svelte/icons/user-check';
	import Users from 'lucide-svelte/icons/users';
	import Loader from 'lucide-svelte/icons/loader-circle';
	import ShieldCheck from 'lucide-svelte/icons/shield-check';
	import ShieldAlert from 'lucide-svelte/icons/shield-alert';
	import { untrack } from 'svelte';
	import type { ApprovalStep } from '$lib/types';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import { Avatar } from '$lib/components/ui/avatar';
	import TierBadge from '$lib/components/common/tier-badge.svelte';
	import TagChip from '$lib/components/calendar/tag-chip.svelte';
	import { NOW } from '$lib/data/clock';
	import { isKnownDomain, linkDomains } from '$lib/data/comms-logic';
	import { getEmployee, LEADERS } from '$lib/data/employees';
	import { CHANNEL_LABELS, TIER_META } from '$lib/data/meta';
	import { formatDateTime } from '$lib/data/dates';
	import { cn, formatNumber } from '$lib/utils';
	import { composer } from './composer.svelte';
	import { sendHold } from './send-hold.svelte';
	import { shortTitle } from './preview-helpers';

	const CODE = '428913';

	const d = $derived(composer.draft);
	const tier = $derived(composer.tier);
	const triggered = $derived(new Set(tier?.reasons.map((r) => r.tier) ?? []));
	const leader = $derived(composer.leader);
	const approver = $derived(getEmployee(d?.sender.approvedById ?? LEADERS.cpo));
	const newDomains = $derived(d ? linkDomains(d).filter((h) => !isKnownDomain(h)) : []);
	/** Two independent confirmers — never the approver or the named sender. */
	const confirmers = $derived(
		[LEADERS.generalCounsel, LEADERS.cfo, LEADERS.chiefOfStaff, LEADERS.cpo]
			.filter((id) => id !== approver?.id && id !== d?.sender.leaderId)
			.slice(0, 2)
			.map((id) => getEmployee(id)!)
	);
	const isNow = $derived(!d?.scheduledAt);
	const cov = $derived(composer.coverage);

	// step state
	let reviewed = $state(false);
	let approverSigned = $state(false);
	let code = $state('');
	let codeSent = $state(false);
	let domainAck = $state(false);
	let dual = $state<Record<string, 'idle' | 'pending' | 'done'>>({});
	let device = $state<'idle' | 'waiting' | 'done' | 'declined'>('idle');
	let ackWarnings = $state(false);

	$effect(() => {
		if (!composer.sendOpen) return;
		untrack(() => {
			reviewed = false;
			approverSigned = !!d?.approvals.some((a) => a.status === 'approved' && (a.role === 'approver' || a.role === 'verifier'));
			code = '';
			codeSent = false;
			domainAck = false;
			dual = {};
			device = 'idle';
			ackWarnings = false;
		});
	});

	const needApprover = $derived((tier?.tier ?? 1) >= 2);
	const needVerify = $derived(triggered.has(3));
	const needDual = $derived(triggered.has(4));
	const needDevice = $derived(triggered.has(5));

	const order = $derived(
		[needApprover && 'approver', needVerify && 'verify', needDual && 'dual', needDevice && 'device', 'review'].filter(Boolean) as string[]
	);
	const num = (k: string) => order.indexOf(k) + 1;

	const verifyOk = $derived(code.replace(/\s/g, '') === CODE && (!newDomains.length || domainAck));
	const dualOk = $derived(confirmers.every((c) => dual[c.id] === 'done'));
	const stepsOk = $derived(
		reviewed && (!needApprover || approverSigned) && (!needVerify || verifyOk) && (!needDual || dualOk) && (!needDevice || device === 'done')
	);
	const blocked = $derived(composer.failCount > 0);
	const ready = $derived(stepsOk && !blocked && (!composer.warnCount || ackWarnings));

	function confirmAs(id: string) {
		dual[id] = 'pending';
		setTimeout(() => (dual[id] = 'done'), 700);
	}

	function sendCode() {
		codeSent = true;
	}

	function commit() {
		if (!d || !ready || !tier) return;
		const at = NOW;
		const approvals: ApprovalStep[] = [];
		if (needApprover && approver) approvals.push({ approverId: approver.id, role: needVerify ? 'verifier' : 'approver', status: 'approved', at });
		if (needDual) for (const c of confirmers) approvals.push({ approverId: c.id, role: 'second_confirmer', status: 'approved', at });
		if (needDevice && leader) approvals.push({ approverId: leader.id, role: 'sender', status: 'approved', at });
		if (needApprover && approver && !d.sender.approvedById) d.sender.approvedById = approver.id;
		composer.save({ quiet: true });
		sendHold.start({
			messageId: d.id,
			title: d.title,
			target: isNow ? 'sent' : 'scheduled',
			scheduledAt: d.scheduledAt,
			recipients: cov.delivered,
			approvals,
			fallback: needApprover ? 'approved' : 'draft'
		});
		composer.sendOpen = false;
	}

	const stepCls = (done: boolean) =>
		cn('relative rounded-lg border p-3', done ? 'border-emerald-200 bg-emerald-50/50' : 'bg-background');
</script>

{#snippet stepHead(n: number, title: string, done: boolean, tierN: number)}
	<div class="flex items-center gap-2">
		<span class={cn('inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold', done ? 'bg-emerald-600 text-white' : 'bg-muted text-muted-foreground')}>
			{#if done}<Check class="size-3" strokeWidth={3} />{:else}{n}{/if}
		</span>
		<span class="text-[13px] font-medium">{title}</span>
		<span class={cn('ml-auto rounded px-1 text-[10px] font-semibold', TIER_META[tierN as 1 | 2 | 3 | 4 | 5].tone)}>T{tierN}</span>
	</div>
{/snippet}

<Dialog.Root bind:open={composer.sendOpen}>
	<Dialog.Content class="max-w-xl gap-0 p-0">
		{#if d && tier}
			<Dialog.Header class="border-b px-5 pt-5 pb-3">
				<Dialog.Title class="flex items-center gap-2">
					{#if isNow}<Send class="size-4" /> Confirm send{:else}<CalendarClock class="size-4" /> Confirm schedule{/if}
				</Dialog.Title>
				<Dialog.Description>Review the plain-English summary, then complete the {tier.label.toLowerCase()} step{tier.tier > 1 ? 's' : ''}.</Dialog.Description>
			</Dialog.Header>

			<div class="space-y-4 px-5 py-4">
				<!-- Summary -->
				<dl class="grid grid-cols-[110px_1fr] gap-x-3 gap-y-2 rounded-lg border bg-surface p-3 text-[13px]">
					<dt class="text-muted-foreground">Message</dt>
					<dd class="font-medium">{d.title}</dd>
					<dt class="text-muted-foreground">Sent from</dt>
					<dd>
						{#if leader}
							<span class="inline-flex items-center gap-1.5"><Avatar name={leader.name} size="xs" />{leader.name} · {shortTitle(leader.title)}</span>
							<div class="text-[11px] text-muted-foreground">Labelled “Sent by Northstar Comms on behalf of {leader.name}”</div>
						{:else}{d.sender.organizationName} (organization){/if}
					</dd>
					<dt class="text-muted-foreground">Audience</dt>
					<dd>
						{composer.audience?.name} · <span class="font-semibold tabular-nums">{formatNumber(cov.delivered)}</span> deliverable
						<div class="text-[11px] text-muted-foreground">{composer.result?.suppressed.length ?? 0} excluded by global suppressions{cov.unreached ? ` · ${cov.unreached} unreachable` : ''}</div>
					</dd>
					<dt class="text-muted-foreground">Channels</dt>
					<dd>
						{composer.enabledChannels.map((c) => CHANNEL_LABELS[c]).join(', ') || 'None'}
						<div class="text-[11px] text-muted-foreground">{d.channelPlan.strategy === 'best' ? 'One best channel per person' : d.channelPlan.emailFallback ? `Email fallback for unreachable chat users (${cov.fallback})` : 'No fallback'}</div>
					</dd>
					<dt class="text-muted-foreground">Schedule</dt>
					<dd>{isNow ? 'Now — after a 10-second unsend window' : `${formatDateTime(d.scheduledAt!)} ET${d.recipientLocalTime ? ' · recipient local time' : ''}`}</dd>
					<dt class="text-muted-foreground">Tags</dt>
					<dd class="flex flex-wrap gap-1">{#each d.tags as t (t)}<TagChip tag={t} />{:else}<span class="text-muted-foreground">None</span>{/each}</dd>
					<dt class="text-muted-foreground">Confirmation</dt>
					<dd><TierBadge tier={tier.tier} /> <span class="text-[11px] text-muted-foreground">{tier.reasons[0]?.text}</span></dd>
				</dl>

				{#if blocked}
					<div class="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
						<CircleX class="mt-px size-4 shrink-0" />
						<div class="flex-1">
							<div class="font-semibold">{composer.failCount} blocking pre-send check{composer.failCount > 1 ? 's' : ''}</div>
							<ul class="mt-0.5 list-disc pl-4">{#each composer.checks.filter((c) => c.status === 'fail') as c (c.id)}<li>{c.title}</li>{/each}</ul>
						</div>
						<Button size="xs" variant="outline" onclick={() => { composer.sendOpen = false; composer.pane = 'checks'; }}>Review checks</Button>
					</div>
				{/if}

				<!-- Steps -->
				<div class="space-y-2">
					{#if needApprover}
						<div class={stepCls(approverSigned)}>
							{@render stepHead(num('approver'), 'Approver sign-off', approverSigned, 2)}
							<label class="mt-2 flex items-center gap-2 text-xs">
								<Checkbox bind:checked={approverSigned} />
								{#if approver}<Avatar name={approver.name} size="xs" />{/if}
								<span><strong>{approver?.name}</strong> ({approver?.title}) has approved content and audience</span>
							</label>
						</div>
					{/if}

					{#if needVerify}
						<div class={stepCls(verifyOk)}>
							{@render stepHead(num('verify'), 'Verified approval', verifyOk, 3)}
							<p class="mt-1 text-[11px] text-muted-foreground">{tier.reasons.filter((r) => r.tier === 3).map((r) => r.text).join(' · ')}</p>
							<div class="mt-2 flex flex-wrap items-center gap-2">
								{#if !codeSent}
									<Button size="sm" variant="outline" onclick={sendCode}><KeyRound /> Send code to {approver?.firstName}’s authenticator</Button>
								{:else}
									<input
										class="h-8 w-32 rounded-md border bg-background px-2 text-center font-mono text-[15px] tracking-[0.3em] shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
										inputmode="numeric"
										maxlength="7"
										placeholder="000000"
										aria-label="6-digit verification code"
										bind:value={code}
									/>
									<span class="text-[11px] text-muted-foreground">Demo code <button type="button" class="font-mono font-semibold text-brand hover:underline" onclick={() => (code = CODE)}>428 913</button></span>
									{#if code.replace(/\s/g, '') === CODE}<span class="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700"><ShieldCheck class="size-3.5" /> Verified</span>{/if}
								{/if}
							</div>
							{#if newDomains.length}
								<label class="mt-2 flex items-start gap-2 text-xs">
									<Checkbox bind:checked={domainAck} class="mt-px" />
									<span>I confirm the new external domain{newDomains.length > 1 ? 's' : ''} <strong>{newDomains.join(', ')}</strong> {newDomains.length > 1 ? 'are' : 'is'} legitimate and intended</span>
								</label>
							{/if}
						</div>
					{/if}

					{#if needDual}
						<div class={stepCls(dualOk)}>
							{@render stepHead(num('dual'), 'Dual control — two independent confirmers', dualOk, 4)}
							<p class="mt-1 flex items-center gap-1 text-[11px] text-orange-700"><ShieldAlert class="size-3" /> {tier.reasons.find((r) => r.tier === 4)?.text}</p>
							<div class="mt-2 grid gap-1.5 sm:grid-cols-2">
								{#each confirmers as c (c.id)}
									<div class="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
										<Avatar name={c.name} size="sm" />
										<div class="min-w-0 flex-1 leading-tight">
											<div class="truncate text-xs font-medium">{c.name}</div>
											<div class="truncate text-[10.5px] text-muted-foreground">{shortTitle(c.title)}</div>
										</div>
										{#if dual[c.id] === 'done'}
											<span class="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700"><UserCheck class="size-3.5" /> Confirmed</span>
										{:else if dual[c.id] === 'pending'}
											<Loader class="size-4 animate-spin text-muted-foreground" />
										{:else}
											<Button size="xs" variant="outline" onclick={() => confirmAs(c.id)}>Confirm</Button>
										{/if}
									</div>
								{/each}
							</div>
						</div>
					{/if}

					{#if needDevice && leader}
						<div class={stepCls(device === 'done')}>
							{@render stepHead(num('device'), `Sender confirmation from ${leader.name}`, device === 'done', 5)}
							{#if device === 'idle'}
								<p class="mt-1 text-[11px] text-muted-foreground">Because this goes out under {leader.firstName}’s name, they confirm from their own device.</p>
								<Button size="sm" variant="outline" class="mt-2" onclick={() => (device = 'waiting')}><Smartphone /> Send push to {leader.firstName}’s iPhone</Button>
							{:else}
								<div class="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
									<div class="mx-auto w-[190px] shrink-0 rounded-[22px] border-[5px] border-zinc-800 bg-gradient-to-b from-indigo-200 to-violet-200 p-2 pt-5 sm:mx-0">
										<div class="rounded-xl bg-white/90 p-2 text-[10.5px] leading-snug shadow">
											<div class="flex items-center gap-1 font-semibold"><span class="inline-flex size-3.5 items-center justify-center rounded bg-primary text-[7px] text-primary-foreground">C</span> Cadence <span class="ml-auto font-normal text-zinc-400">now</span></div>
											<div class="mt-0.5">Confirm sending “{d.title}” to {formatNumber(cov.delivered)} people on your behalf?</div>
											{#if device === 'done'}<div class="mt-1 font-semibold text-emerald-700">✓ Confirmed with Face ID</div>{:else if device === 'declined'}<div class="mt-1 font-semibold text-red-700">✕ Declined</div>{/if}
										</div>
									</div>
									<div class="min-w-0 flex-1 space-y-2">
										{#if device === 'waiting'}
											<div class="flex items-center gap-2 text-xs"><Loader class="size-3.5 animate-spin" /> Waiting for {leader.name} to confirm on iPhone…</div>
											<div class="flex flex-wrap gap-1.5">
												<Button size="sm" onclick={() => (device = 'done')}><UserCheck /> Simulate leader confirm</Button>
												<Button size="sm" variant="ghost" onclick={() => (device = 'declined')}>Simulate decline</Button>
											</div>
										{:else if device === 'done'}
											<div class="flex items-center gap-1.5 text-xs font-medium text-emerald-700"><ShieldCheck class="size-4" /> {leader.name} confirmed on their own device</div>
										{:else}
											<div class="text-xs text-red-700">{leader.firstName} declined. Talk to them, then request again.</div>
											<Button size="sm" variant="outline" onclick={() => (device = 'waiting')}>Request again</Button>
										{/if}
									</div>
								</div>
							{/if}
						</div>
					{/if}

					<div class={stepCls(reviewed)}>
						{@render stepHead(num('review'), tier.tier === 1 ? 'Direct confirm' : 'Author confirmation', reviewed, 1)}
						<label class="mt-2 flex items-center gap-2 text-xs">
							<Checkbox bind:checked={reviewed} />
							<span>I’ve reviewed the content, audience of {formatNumber(cov.delivered)} and timing</span>
						</label>
						{#if composer.warnCount}
							<label class="mt-1.5 flex items-center gap-2 text-xs text-amber-800">
								<Checkbox bind:checked={ackWarnings} />
								<span>Proceed despite {composer.warnCount} pre-send warning{composer.warnCount > 1 ? 's' : ''}</span>
							</label>
						{/if}
					</div>
				</div>
			</div>

			<Dialog.Footer class="border-t px-5 py-3">
				<span class="mr-auto hidden items-center gap-1 text-[11px] text-muted-foreground sm:inline-flex"><Users class="size-3" /> 10-second unsend window after confirming</span>
				<Button variant="outline" onclick={() => (composer.sendOpen = false)}>Cancel</Button>
				<Button disabled={!ready} onclick={commit}>
					{#if isNow}<Send /> Send now{:else}<CalendarClock /> Schedule · {formatDateTime(d.scheduledAt!)}{/if}
				</Button>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>
