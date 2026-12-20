<script lang="ts">
	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import ExternalLink from 'lucide-svelte/icons/external-link';
	import Copy from 'lucide-svelte/icons/copy';
	import Ban from 'lucide-svelte/icons/ban';
	import FilePen from 'lucide-svelte/icons/file-pen';
	import ChevronDown from 'lucide-svelte/icons/chevron-down';
	import Lock from 'lucide-svelte/icons/lock';
	import Repeat from 'lucide-svelte/icons/repeat';
	import AlertTriangle from 'lucide-svelte/icons/triangle-alert';
	import Info from 'lucide-svelte/icons/info';
	import Trash from 'lucide-svelte/icons/trash-2';
	import SquareDashed from 'lucide-svelte/icons/square-dashed';
	import Flag from 'lucide-svelte/icons/flag';
	import Check from 'lucide-svelte/icons/check';
	import Clock from 'lucide-svelte/icons/clock';
	import type { ChannelKey, MessageStatus } from '$lib/types';
	import * as Sheet from '$lib/components/ui/sheet';
	import * as Popover from '$lib/components/ui/popover';
	import { Button } from '$lib/components/ui/button';
	import { Avatar } from '$lib/components/ui/avatar';
	import StatusPill from '$lib/components/common/status-pill.svelte';
	import TierBadge from '$lib/components/common/tier-badge.svelte';
	import ChannelGlyphs from './channel-glyphs.svelte';
	import TagChip from './tag-chip.svelte';
	import { comms } from '$lib/stores/comms.svelte';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { ui } from '$lib/stores/ui.svelte';
	import { getEmployee } from '$lib/data/employees';
	import { formatDateTime, formatDay, formatTime, timeOf, WEEKDAYS_LONG } from '$lib/data/dates';
	import { CHANNEL_LABELS, FORMAT_LABELS, MOMENT_META, REPLY_ROUTING_LABELS, STATUS_META, STATUS_ORDER } from '$lib/data/meta';
	import { placeholderRisk, nextOccurrence } from '$lib/data/comms-logic';
	import { planner } from './planner.svelte';
	import { cn, pct } from '$lib/utils';

	const sel = $derived(planner.selection);
	const m = $derived(sel?.kind === 'message' ? comms.get(sel.id) : undefined);
	const p = $derived(sel?.kind === 'placeholder' ? comms.placeholders.find((x) => x.id === sel.id) : undefined);
	const mo = $derived(sel?.kind === 'moment' ? comms.moments.find((x) => x.id === sel.id) : undefined);
	const open = $derived(!!(m || p || mo));

	const tier = $derived(m ? planner.tier(m.id) : null);
	const risk = $derived(m ? planner.risk(m.id) : null);
	const channels = $derived(m ? (['slack', 'teams', 'email'] as ChannelKey[]).filter((c) => m.channelPlan[c]) : []);
	const schedWarnings = $derived(m ? (planner.scheduleWarnings.get(m.id) ?? []) : []);
	const collisions = $derived(m ? comms.collisionsFor(m.id) : []);
	const audResult = $derived(m ? audienceStore.result(m.audienceId) : undefined);
	const next = $derived(m ? nextOccurrence(m) : null);

	let statusOpen = $state(false);

	function close() {
		planner.selection = null;
	}

	function changeStatus(s: MessageStatus) {
		statusOpen = false;
		if (m) planner.requestStatus(m.id, s);
	}

	function duplicate() {
		if (!m) return;
		const copy = comms.duplicate(m.id);
		if (copy) {
			planner.selection = { kind: 'message', id: copy.id };
			ui.toast({ title: 'Duplicated as draft', description: copy.title, tone: 'success' });
		}
	}

	function cancel() {
		if (!m) return;
		const prev = m.status;
		const id = m.id;
		comms.setStatus(id, 'cancelled');
		ui.toast({ title: 'Message cancelled', description: m.title, action: { label: 'Undo', onClick: () => comms.setStatus(id, prev) } });
	}

	function convert() {
		if (!p) return;
		const msg = comms.convertPlaceholder(p.id);
		if (msg) {
			planner.selection = { kind: 'message', id: msg.id };
			ui.toast({
				title: 'Converted to draft',
				description: msg.title,
				tone: 'success',
				action: { label: 'Open in Composer', onClick: () => goto(`${base}/composer?id=${msg.id}`) }
			});
		}
	}

	function removeHold() {
		if (!p) return;
		const snapshot = { ...p };
		comms.removePlaceholder(p.id);
		close();
		ui.toast({ title: 'Hold released', description: snapshot.title, action: { label: 'Undo', onClick: () => comms.addPlaceholder(snapshot) } });
	}

	const RECUR = { weekly: 'Every', biweekly: 'Every other', monthly: 'Monthly on' } as const;
</script>

{#snippet row(label: string)}
	<dt class="pt-px text-muted-foreground">{label}</dt>
{/snippet}

<Sheet.Root {open} onOpenChange={(o) => !o && close()}>
	<Sheet.Content side="right" class="sm:max-w-[440px]">
		{#if m && tier && risk}
			<Sheet.Header>
				<div class="flex items-center gap-1.5">
					<StatusPill status={m.status} />
					<TierBadge tier={tier.tier} />
					{#if m.recurrence}<span class="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><Repeat class="size-3" />Recurring</span>{/if}
				</div>
				<Sheet.Title class="text-[15px] leading-snug font-semibold">{m.title}</Sheet.Title>
				{#if m.subject}<Sheet.Description class="text-xs">{m.subject}</Sheet.Description>{/if}
			</Sheet.Header>

			<Sheet.Body class="space-y-5">
				{#if risk.atRisk}
					<div class="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/60 px-3 py-2 text-xs text-red-800">
						<AlertTriangle class="mt-px size-3.5 shrink-0" />
						<span><span class="font-semibold">At risk</span> — {risk.reason}</span>
					</div>
				{/if}

				<dl class="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-xs">
					{@render row('Send time')}
					<dd>
						{#if m.scheduledAt}
							<span class="font-medium">{formatDateTime(sel?.kind === 'message' && sel.date && m.recurrence ? `${sel.date}T${timeOf(m.scheduledAt)}` : m.scheduledAt)}</span>
							<span class="text-muted-foreground"> ET{m.recipientLocalTime ? ' · recipient local time' : ''}</span>
							{#if m.recurrence}
								<div class="text-muted-foreground">
									{RECUR[m.recurrence.frequency]} {m.recurrence.frequency === 'monthly' ? `day ${Number(m.scheduledAt.slice(8, 10))}` : WEEKDAYS_LONG[m.recurrence.weekday]}
									at {formatTime(timeOf(m.scheduledAt))}{m.recurrence.until ? ` until ${formatDay(m.recurrence.until)}` : ''}
									{#if next}· next {formatDateTime(next)}{/if}
								</div>
							{/if}
						{:else}<span class="text-muted-foreground">Not scheduled</span>{/if}
					</dd>
					{@render row('Audience')}
					<dd>
						<a href={`${base}/audiences?id=${m.audienceId}`} class="font-medium hover:underline">{audienceStore.get(m.audienceId)?.name}</a>
						<span class="text-muted-foreground tabular-nums"> · {audienceStore.size(m.audienceId)} people</span>
						{#if audResult}
							{const n = $derived(audResult.recipientIds.length)}
							<div class="mt-1 flex flex-wrap gap-x-2.5 text-[11px] text-muted-foreground tabular-nums">
								<span>Slack {pct(audResult.channels.slack.reachable, n)}</span>
								<span>Teams {pct(audResult.channels.teams.reachable, n)}</span>
								<span>Email {pct(audResult.channels.email.reachable, n)}</span>
								{#if audResult.suppressed.length}<span>{audResult.suppressed.length} suppressed</span>{/if}
							</div>
						{/if}
					</dd>
					{@render row('Channels')}
					<dd class="flex flex-wrap items-center gap-1.5">
						<ChannelGlyphs {channels} />
						{channels.map((c) => CHANNEL_LABELS[c]).join(', ')}
						{#if m.channelPlan.emailFallback && !m.channelPlan.email}<span class="text-muted-foreground">+ email fallback</span>{/if}
						<span class="text-muted-foreground">· {m.channelPlan.strategy === 'all' ? 'every channel' : 'best channel per person'}</span>
					</dd>
					{@render row('Sender')}
					<dd>
						{#if m.sender.type === 'leader_via_app'}
							{const leader = $derived(getEmployee(m.sender.leaderId))}
							<div class="flex items-center gap-2">
								{#if leader}<Avatar name={leader.name} size="xs" />{/if}
								<span class="font-medium">{leader?.name}</span>
								<span class="truncate text-muted-foreground">{leader?.title}</span>
							</div>
							<div class="mt-0.5 text-[11px] text-muted-foreground">Sent by {m.sender.organizationName} on behalf of {leader?.name}</div>
						{:else}
							<span class="font-medium">{m.sender.organizationName}</span> <span class="text-muted-foreground">· organization identity</span>
						{/if}
					</dd>
					{@render row('Prepared by')}
					<dd>{getEmployee(m.sender.preparedById)?.name}</dd>
					{@render row('Approved by')}
					<dd>{getEmployee(m.sender.approvedById)?.name ?? '—'}</dd>
					{@render row('Replies')}
					<dd>{REPLY_ROUTING_LABELS[m.sender.replyRouting]}{m.sender.replyAddress ? ` · ${m.sender.replyAddress}` : ''}</dd>
					{@render row('Owner')}
					<dd>{getEmployee(m.ownerId)?.name}</dd>
					{@render row('Format')}
					<dd>{FORMAT_LABELS[m.format]}</dd>
					{#if m.tags.length}
						{@render row('Tags')}
						<dd class="flex flex-wrap gap-1">{#each m.tags as t (t)}<TagChip tag={t} />{/each}</dd>
					{/if}
				</dl>

				<section>
					<h3 class="mb-1.5 text-xs font-semibold">Why Tier {tier.tier}: {tier.label}</h3>
					<p class="mb-1.5 text-[11px] text-muted-foreground">{tier.requirement}</p>
					<ul class="space-y-1 rounded-lg border px-3 py-2">
						{#each tier.reasons as r (r.text)}
							<li class="flex items-start gap-2 text-xs"><span class="mt-px rounded bg-muted px-1 text-[10px] font-semibold">T{r.tier}</span>{r.text}</li>
						{/each}
					</ul>
				</section>

				{#if m.approvals.length}
					<section>
						<h3 class="mb-1.5 text-xs font-semibold">Approvals</h3>
						<ul class="divide-y rounded-lg border">
							{#each m.approvals as a, i (i)}
								{const person = $derived(getEmployee(a.approverId))}
								<li class="flex items-center gap-2 px-3 py-2 text-xs">
									{#if person}<Avatar name={person.name} size="xs" />{/if}
									<span class="font-medium">{person?.name}</span>
									<span class="text-muted-foreground">{a.role.replace('_', ' ')}</span>
									<span
										class={cn(
											'ml-auto inline-flex items-center gap-1 rounded px-1.5 py-px text-[10px] font-medium',
											a.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : a.status === 'pending' ? 'bg-amber-50 text-amber-800' : 'bg-red-50 text-red-700'
										)}
									>
										{#if a.status === 'approved'}<Check class="size-2.5" />{:else if a.status === 'pending'}<Clock class="size-2.5" />{/if}
										{a.status === 'changes_requested' ? 'Changes requested' : a.status === 'approved' ? 'Approved' : 'Pending'}
									</span>
								</li>
							{/each}
						</ul>
					</section>
				{/if}

				{#if schedWarnings.length || collisions.length}
					<section>
						<h3 class="mb-1.5 text-xs font-semibold">Warnings</h3>
						<ul class="space-y-1.5">
							{#each collisions as c (c.id)}
								<li class="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50/60 px-2.5 py-1.5 text-xs text-amber-900">
									<AlertTriangle class="mt-px size-3 shrink-0" />
									<span>{c.text}<span class="text-amber-800/70"> · {c.peopleAffected} people affected</span></span>
								</li>
							{/each}
							{#each schedWarnings as w (w.text)}
								<li
									class={cn(
										'flex items-start gap-2 rounded-md border px-2.5 py-1.5 text-xs',
										w.severity === 'critical' ? 'border-red-200 bg-red-50/60 text-red-800' : w.severity === 'warning' ? 'border-amber-200 bg-amber-50/60 text-amber-900' : 'bg-surface text-muted-foreground'
									)}
								>
									{#if w.severity === 'info'}<Info class="mt-px size-3 shrink-0" />{:else}<AlertTriangle class="mt-px size-3 shrink-0" />{/if}
									<span>{w.text}{#if w.detail}<span class="block text-[11px] opacity-80">{w.detail}</span>{/if}</span>
								</li>
							{/each}
						</ul>
					</section>
				{/if}

				{#if m.metrics}
					{const mt = $derived(m.metrics)}
					<section>
						<h3 class="mb-1.5 text-xs font-semibold">Engagement</h3>
						<div class="grid grid-cols-4 divide-x rounded-lg border text-center">
							{#each [['Delivered', mt.delivered], ['Opened', mt.opened], ['Clicked', mt.clicked], ['Acked', mt.acknowledged]] as const as [label, v] (label)}
								<div class="px-2 py-2">
									<div class="text-sm font-semibold tabular-nums">{v}</div>
									<div class="text-[10px] text-muted-foreground">{label}{label !== 'Delivered' ? ` · ${pct(v, mt.delivered)}` : ''}</div>
								</div>
							{/each}
						</div>
					</section>
				{/if}
			</Sheet.Body>

			<Sheet.Footer class="flex-wrap">
				<Button size="sm" onclick={() => goto(`${base}/composer?id=${m.id}`)}><ExternalLink /> Open in Composer</Button>
				<Popover.Root bind:open={statusOpen}>
					<Popover.Trigger class="inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium shadow-xs hover:bg-accent">
						Change status <ChevronDown class="size-3.5" />
					</Popover.Trigger>
					<Popover.Content class="w-52 p-1" side="top">
						{#each STATUS_ORDER as s (s)}
							<button
								type="button"
								disabled={s === m.status}
								class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent disabled:opacity-50"
								onclick={() => changeStatus(s)}
							>
								<span class={cn('size-1.5 rounded-full', STATUS_META[s].dot)}></span>
								{STATUS_META[s].label}
								{#if STATUS_META[s].gated}<Lock class="ml-auto size-3 text-muted-foreground" aria-label="Requires confirmation" />{/if}
								{#if s === m.status}<Check class="ml-auto size-3" />{/if}
							</button>
						{/each}
					</Popover.Content>
				</Popover.Root>
				<Button size="sm" variant="outline" onclick={duplicate}><Copy /> Duplicate</Button>
				{#if m.status !== 'cancelled' && m.status !== 'sent'}
					<Button size="sm" variant="ghost" class="text-red-700 hover:bg-red-50 hover:text-red-800" onclick={cancel}><Ban /> Cancel</Button>
				{/if}
			</Sheet.Footer>
		{:else if p}
			{const prisk = $derived(placeholderRisk(p))}
			{const owner = $derived(getEmployee(p.ownerId))}
			<Sheet.Header>
				<span class="inline-flex w-fit items-center gap-1 rounded-md border border-dashed border-foreground/30 px-1.5 py-px text-[11px] font-medium text-muted-foreground">
					<SquareDashed class="size-3" /> Placeholder · hold
				</span>
				<Sheet.Title class="text-[15px] font-semibold">{p.title}</Sheet.Title>
				<Sheet.Description class="text-xs">Reserved slot — content not yet written.</Sheet.Description>
			</Sheet.Header>
			<Sheet.Body class="space-y-4">
				{#if prisk.atRisk}
					<div class="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/60 px-3 py-2 text-xs text-red-800">
						<AlertTriangle class="mt-px size-3.5 shrink-0" />{prisk.reason}
					</div>
				{/if}
				<dl class="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-xs">
					{@render row('Slot')}
					<dd class="font-medium">{formatDateTime(p.slotAt)} <span class="font-normal text-muted-foreground">ET</span></dd>
					{@render row('Needed by')}
					<dd class={cn('font-medium', prisk.atRisk && 'text-red-700')}>{formatDay(p.neededBy, { weekday: true })}</dd>
					{@render row('Owner')}
					<dd class="flex items-center gap-2">{#if owner}<Avatar name={owner.name} size="xs" />{/if}{owner?.name}</dd>
					{@render row('Audience')}
					<dd>{#if p.audienceId}{audienceStore.get(p.audienceId)?.name} <span class="text-muted-foreground">· {audienceStore.size(p.audienceId)} people</span>{:else}<span class="text-muted-foreground">TBD</span>{/if}</dd>
					{@render row('Channels')}
					<dd class="flex items-center gap-1.5"><ChannelGlyphs channels={p.channels} />{p.channels.map((c) => CHANNEL_LABELS[c]).join(', ')}</dd>
					{#if p.tags.length}
						{@render row('Tags')}
						<dd class="flex flex-wrap gap-1">{#each p.tags as t (t)}<TagChip tag={t} />{/each}</dd>
					{/if}
					{#if p.notes}
						{@render row('Notes')}
						<dd class="leading-relaxed">{p.notes}</dd>
					{/if}
				</dl>
			</Sheet.Body>
			<Sheet.Footer class="flex-wrap">
				<Button size="sm" onclick={convert}><FilePen /> Convert to draft</Button>
				<Button size="sm" variant="ghost" class="text-red-700 hover:bg-red-50 hover:text-red-800" onclick={removeHold}><Trash /> Release hold</Button>
			</Sheet.Footer>
		{:else if mo}
			{const dayItems = $derived(planner.entriesByDay.get(mo.date) ?? [])}
			<Sheet.Header>
				<span class={cn('inline-flex w-fit items-center gap-1 rounded-md border px-1.5 py-px text-[11px] font-medium', MOMENT_META[mo.kind].tone)}>
					<Flag class="size-3" />{MOMENT_META[mo.kind].label}
				</span>
				<Sheet.Title class="text-[15px] font-semibold">{mo.title}</Sheet.Title>
				<Sheet.Description class="text-xs">Company moment · context layer</Sheet.Description>
			</Sheet.Header>
			<Sheet.Body class="space-y-4">
				<dl class="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-xs">
					{@render row('When')}
					<dd class="font-medium">
						{formatDay(mo.date, { weekday: true })}{mo.endDate ? ` – ${formatDay(mo.endDate, { weekday: true })}` : ''}{mo.time ? ` · ${formatTime(mo.time)} ET` : ''}
					</dd>
					{@render row('Applies to')}
					<dd>{mo.countries.length ? mo.countries.join(', ') : 'Company-wide'}</dd>
					{#if mo.appliesToTags?.length}
						{@render row('Tags in scope')}
						<dd class="flex flex-wrap gap-1">{#each mo.appliesToTags as t (t)}<TagChip tag={t} />{/each}</dd>
					{/if}
					{#if mo.ownerId}
						{@render row('Owner')}
						<dd>{getEmployee(mo.ownerId)?.name}</dd>
					{/if}
				</dl>
				<p class="text-xs leading-relaxed">{mo.description}</p>
				<section>
					<h3 class="mb-1.5 text-xs font-semibold">Messages on {formatDay(mo.date)}</h3>
					{#each dayItems as e (e.key)}
						{const em = $derived(comms.get(e.messageId)!)}
						<button type="button" class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent" onclick={() => (planner.selection = { kind: 'message', id: em.id, date: e.date })}>
							<span class="text-muted-foreground tabular-nums">{formatTime(e.time)}</span>
							<span class="truncate font-medium">{em.title}</span>
							<StatusPill status={comms.entryStatus(em, e)} class="ml-auto" />
						</button>
					{:else}
						<p class="text-xs text-muted-foreground">Nothing scheduled.</p>
					{/each}
				</section>
			</Sheet.Body>
		{/if}
	</Sheet.Content>
</Sheet.Root>
