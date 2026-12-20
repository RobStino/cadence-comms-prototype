<script lang="ts">
	import ShieldCheck from 'lucide-svelte/icons/shield-check';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import AlertTriangle from 'lucide-svelte/icons/triangle-alert';
	import Check from 'lucide-svelte/icons/check';
	import Smartphone from 'lucide-svelte/icons/smartphone';
	import KeyRound from 'lucide-svelte/icons/key-round';
	import UserCheck from 'lucide-svelte/icons/user-check';
	import Loader from 'lucide-svelte/icons/loader-circle';
	import { untrack } from 'svelte';
	import type { ChannelKey, MessageStatus } from '$lib/types';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Avatar } from '$lib/components/ui/avatar';
	import StatusPill from '$lib/components/common/status-pill.svelte';
	import TierBadge from '$lib/components/common/tier-badge.svelte';
	import ChannelGlyphs from './channel-glyphs.svelte';
	import { comms } from '$lib/stores/comms.svelte';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { ui } from '$lib/stores/ui.svelte';
	import { getEmployee } from '$lib/data/employees';
	import { requiredConfirmers } from '$lib/data/comms-logic';
	import { formatDateTime } from '$lib/data/dates';
	import { STATUS_META, TIER_META } from '$lib/data/meta';
	import { CURRENT_USER_ID, NOW } from '$lib/data/clock';
	import { planner } from './planner.svelte';
	import { cn } from '$lib/utils';

	type StepKind = 'self' | 'signoff' | 'verify' | 'second' | 'device';
	interface Step {
		key: string;
		role: string;
		personId: string | null;
		kind: StepKind;
		hint: string;
	}

	const open = $derived(planner.gate !== null);
	const m = $derived(planner.gate ? comms.get(planner.gate.messageId) : undefined);
	const target = $derived<MessageStatus>(planner.gate?.target ?? 'approved');
	const tier = $derived(m ? planner.tier(m.id) : null);
	const size = $derived(m ? audienceStore.size(m.audienceId) : 0);
	const channels = $derived(m ? (['slack', 'teams', 'email'] as ChannelKey[]).filter((c) => m.channelPlan[c]) : []);

	const warnings = $derived.by(() => {
		if (!m) return [] as string[];
		return [
			...(planner.scheduleWarnings.get(m.id) ?? []).filter((w) => w.severity !== 'info').map((w) => w.text),
			...comms.collisionsFor(m.id).map((c) => c.text)
		];
	});

	const steps = $derived.by((): Step[] => {
		if (!m || !tier) return [];
		const kindOf = (role: string): StepKind =>
			role === 'Sender (leader)' ? 'device' : role === 'Second confirmer' ? 'second' : role === 'Verified approver' ? 'verify' : 'signoff';
		const hints: Record<StepKind, string> = {
			self: 'Confirm you have reviewed content, audience and timing',
			signoff: 'Approver signs off on content and audience',
			verify: 'Approver re-verifies links & audience with a second factor',
			second: 'Independent second confirmer (dual control)',
			device: 'Leader confirms from their own device'
		};
		const list = requiredConfirmers(m, tier.tier).map((c) => {
			const kind = kindOf(c.role);
			return { key: c.role, role: c.role, personId: c.personId, kind, hint: hints[kind] };
		});
		if (!list.length) list.push({ key: 'self', role: 'Author', personId: CURRENT_USER_ID, kind: 'self', hint: hints.self });
		return list;
	});

	let progress = $state<Record<string, 'idle' | 'pending' | 'done'>>({});
	let code = $state<Record<string, string>>({});
	let ackWarnings = $state(false);
	let ackSend = $state(false);

	/** Pre-fill sign-offs already recorded on the message. */
	function alreadyDone(s: Step): boolean {
		if (!m) return false;
		const roles: Record<StepKind, string[]> = { signoff: ['approver', 'verifier'], verify: ['verifier'], second: ['second_confirmer'], device: ['sender'], self: [] };
		const role = roles[s.kind];
		return m.approvals.some((a) => a.status === 'approved' && role.includes(a.role) && (s.kind === 'signoff' || !s.personId || a.approverId === s.personId));
	}

	// Reset progress only when a new gate opens (not on unrelated store updates).
	$effect(() => {
		if (!planner.gate) return;
		untrack(() => {
			const next: Record<string, 'idle' | 'pending' | 'done'> = {};
			for (const s of steps) next[s.key] = alreadyDone(s) ? 'done' : 'idle';
			progress = next;
			code = {};
			ackWarnings = false;
			ackSend = false;
		});
	});

	function act(s: Step) {
		if (s.kind === 'device' || s.kind === 'verify') {
			progress[s.key] = 'pending';
			setTimeout(() => (progress[s.key] = 'done'), s.kind === 'device' ? 1400 : 700);
		} else progress[s.key] = 'done';
	}

	const allSigned = $derived(steps.every((s) => progress[s.key] === 'done'));
	const ready = $derived(allSigned && (!warnings.length || ackWarnings) && (target !== 'sent' || ackSend));

	const verb = $derived(target === 'approved' ? 'Approve' : target === 'scheduled' ? 'Schedule' : 'Send now');

	function close() {
		planner.gate = null;
	}

	function commit() {
		if (!m || !ready) return;
		const prev = m.status;
		const id = m.id;
		const approvals = [...m.approvals];
		for (const s of steps) {
			if (s.kind === 'self' || !s.personId) continue;
			const role = s.kind === 'device' ? 'sender' : s.kind === 'second' ? 'second_confirmer' : s.kind === 'verify' ? 'verifier' : 'approver';
			const i = approvals.findIndex((a) => a.role === role);
			const step = { approverId: s.personId, role, status: 'approved', at: NOW } as const;
			if (i >= 0) approvals[i] = { ...approvals[i]!, status: 'approved', at: approvals[i]!.at ?? NOW };
			else approvals.push(step);
		}
		const approver = steps.find((s) => s.kind === 'signoff' || s.kind === 'verify')?.personId ?? null;
		comms.update(id, {
			status: target,
			approvals,
			sender: { ...m.sender, approvedById: m.sender.approvedById ?? approver },
			...(target === 'sent' ? { scheduledAt: NOW } : {})
		});
		ui.toast({
			title: target === 'sent' ? `Sending to ${size} people` : `${STATUS_META[target].label}: ${m.title}`,
			description: `Tier ${tier?.tier} · ${steps.length} confirmation${steps.length > 1 ? 's' : ''} recorded`,
			tone: 'success',
			action: target === 'sent' ? { label: 'Unsend', onClick: () => comms.setStatus(id, prev) } : { label: 'Undo', onClick: () => comms.setStatus(id, prev) }
		});
		close();
	}
</script>

<Dialog.Root {open} onOpenChange={(o) => !o && close()}>
	<Dialog.Content class="max-w-xl gap-0 p-0">
		{#if m && tier}
			<Dialog.Header class="border-b px-5 pt-5 pb-4">
				<Dialog.Title class="flex items-center gap-2 text-[15px]">
					<ShieldCheck class="size-4 text-brand" />
					{target === 'sent' ? 'Send confirmation' : target === 'scheduled' ? 'Schedule confirmation' : 'Approval required'}
				</Dialog.Title>
				<Dialog.Description class="text-[13px]">
					<span class="font-medium text-foreground">{m.title}</span>
				</Dialog.Description>
				<div class="mt-1.5 flex items-center gap-1.5">
					<StatusPill status={m.status} />
					<ArrowRight class="size-3.5 text-muted-foreground" />
					<StatusPill status={target} />
				</div>
			</Dialog.Header>

			<div class="max-h-[60dvh] space-y-4 overflow-y-auto px-5 py-4 scrollbar-thin">
				<!-- Plain summary -->
				<dl class="grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-1.5 text-xs">
					<dt class="text-muted-foreground">From</dt>
					<dd class="font-medium">
						{#if m.sender.type === 'leader_via_app'}
							Sent by {m.sender.organizationName} on behalf of {getEmployee(m.sender.leaderId)?.name}
						{:else}{m.sender.organizationName}{/if}
					</dd>
					<dt class="text-muted-foreground">To</dt>
					<dd><span class="font-medium">{audienceStore.get(m.audienceId)?.name}</span> · <span class="tabular-nums">{size}</span> people</dd>
					<dt class="text-muted-foreground">Channels</dt>
					<dd class="flex items-center gap-1.5"><ChannelGlyphs {channels} />{channels.map((c) => c[0]!.toUpperCase() + c.slice(1)).join(', ')}{m.channelPlan.emailFallback ? ' + email fallback' : ''}</dd>
					<dt class="text-muted-foreground">When</dt>
					<dd class="font-medium">
						{#if target === 'sent'}Immediately{#if m.scheduledAt && m.scheduledAt > NOW} <span class="font-normal text-muted-foreground">(instead of {formatDateTime(m.scheduledAt)})</span>{/if}
						{:else}{m.scheduledAt ? formatDateTime(m.scheduledAt) : 'Not scheduled'}{/if}
					</dd>
				</dl>

				<!-- Tier -->
				<div class="rounded-lg border">
					<div class="flex items-center gap-2 border-b px-3 py-2">
						<TierBadge tier={tier.tier} />
						<span class="text-xs text-muted-foreground">{TIER_META[tier.tier].requirement}</span>
					</div>
					<ul class="space-y-1 px-3 py-2">
						{#each tier.reasons as r (r.text)}
							<li class="flex items-start gap-2 text-xs">
								<span class="mt-px shrink-0 rounded bg-muted px-1 text-[10px] font-semibold tabular-nums">T{r.tier}</span>
								<span>{r.text}</span>
							</li>
						{/each}
					</ul>
				</div>

				<!-- Warnings -->
				{#if warnings.length}
					<div class="rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2">
						<div class="mb-1 flex items-center gap-1.5 text-xs font-semibold text-amber-900"><AlertTriangle class="size-3.5" /> {warnings.length} active warning{warnings.length > 1 ? 's' : ''}</div>
						<ul class="space-y-0.5">
							{#each warnings as w (w)}<li class="text-[11px] text-amber-900">• {w}</li>{/each}
						</ul>
						<label class="mt-2 flex items-center gap-2 text-xs font-medium text-amber-950">
							<input type="checkbox" class="size-3.5 accent-amber-700" bind:checked={ackWarnings} />
							I’ve reviewed these warnings and want to proceed
						</label>
					</div>
				{/if}

				<!-- Required confirmations -->
				<div>
					<div class="mb-1.5 text-xs font-semibold">Required confirmation{steps.length > 1 ? 's' : ''}</div>
					<ul class="divide-y rounded-lg border">
						{#each steps as s (s.key)}
							{const p = $derived(getEmployee(s.personId))}
							{const st = $derived(progress[s.key] ?? 'idle')}
							<li class="flex flex-wrap items-center gap-2.5 px-3 py-2.5">
								{#if p}<Avatar name={p.name} size="sm" />{/if}
								<div class="min-w-0 flex-1">
									<div class="text-xs font-medium">{s.role}{p ? ` · ${p.name}` : ''}</div>
									<div class="text-[11px] text-muted-foreground">{s.hint}</div>
								</div>
								{#if st === 'done'}
									<span class="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700">
										<Check class="size-3" />
										{s.kind === 'device' ? 'Confirmed on device' : s.kind === 'verify' ? 'Verified' : s.kind === 'self' ? 'Confirmed' : 'Signed off'}
									</span>
								{:else if st === 'pending'}
									<span class="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
										<Loader class="size-3 animate-spin" />{s.kind === 'device' ? `Waiting for ${p?.firstName ?? 'leader'}’s phone…` : 'Verifying…'}
									</span>
								{:else if s.kind === 'verify'}
									<div class="flex items-center gap-1">
										<input
											class="h-7 w-20 rounded-md border px-2 text-center font-mono text-xs tracking-widest outline-none focus-visible:border-ring"
											inputmode="numeric"
											maxlength="6"
											placeholder="000000"
											aria-label="6-digit verification code"
											bind:value={code[s.key]}
										/>
										<Button size="xs" variant="outline" disabled={(code[s.key] ?? '').length !== 6} onclick={() => act(s)}><KeyRound /> Verify</Button>
									</div>
								{:else}
									<Button size="xs" variant="outline" onclick={() => act(s)}>
										{#if s.kind === 'device'}<Smartphone /> Request device confirmation{:else}<UserCheck /> {s.kind === 'self' ? 'Confirm' : 'Record sign-off'}{/if}
									</Button>
								{/if}
							</li>
						{/each}
					</ul>
				</div>

				{#if target === 'sent'}
					<label class="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/50 px-3 py-2 text-xs font-medium text-red-900">
						<input type="checkbox" class="mt-0.5 size-3.5 accent-red-700" bind:checked={ackSend} />
						I understand this sends immediately to {size} people across {channels.length} channel{channels.length > 1 ? 's' : ''}.
					</label>
				{/if}
			</div>

			<div class="flex flex-col-reverse gap-2 border-t px-5 py-3 sm:flex-row sm:items-center">
				<span class="text-[11px] text-muted-foreground sm:mr-auto">
					{steps.filter((s) => progress[s.key] === 'done').length}/{steps.length} confirmations
				</span>
				<Button variant="outline" onclick={close}>Keep in {STATUS_META[m.status].label}</Button>
				<Button variant={target === 'sent' ? 'destructive' : 'default'} disabled={!ready} onclick={commit}>{verb}</Button>
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>
