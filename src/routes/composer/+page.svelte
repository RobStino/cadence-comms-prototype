<script lang="ts">
	import { untrack } from 'svelte';
	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Save from 'lucide-svelte/icons/save';
	import Send from 'lucide-svelte/icons/send';
	import CalendarClock from 'lucide-svelte/icons/calendar-clock';
	import LayoutTemplate from 'lucide-svelte/icons/layout-template';
	import PenLine from 'lucide-svelte/icons/pen-line';
	import Eye from 'lucide-svelte/icons/eye';
	import ListChecks from 'lucide-svelte/icons/list-checks';
	import Users from 'lucide-svelte/icons/users';
	import Radio from 'lucide-svelte/icons/radio';
	import Clock from 'lucide-svelte/icons/clock';
	import Tags from 'lucide-svelte/icons/tags';
	import UserRound from 'lucide-svelte/icons/user-round';
	import Blocks from 'lucide-svelte/icons/blocks';
	import CircleCheck from 'lucide-svelte/icons/circle-check';
	import Copy from 'lucide-svelte/icons/copy';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import StatusPill from '$lib/components/common/status-pill.svelte';
	import { comms } from '$lib/stores/comms.svelte';
	import { ui } from '$lib/stores/ui.svelte';
	import { NOW } from '$lib/data/clock';
	import { FORMAT_LABELS } from '$lib/data/meta';
	import { formatDateTime } from '$lib/data/dates';
	import { cn } from '$lib/utils';
	import { composer, type Pane } from '$lib/components/composer/composer.svelte';
	import { sendHold } from '$lib/components/composer/send-hold.svelte';
	import MessageSwitcher from '$lib/components/composer/message-switcher.svelte';
	import TierPopover from '$lib/components/composer/tier-popover.svelte';
	import PresetDialog from '$lib/components/composer/preset-dialog.svelte';
	import Section from '$lib/components/composer/section.svelte';
	import AudiencePicker from '$lib/components/composer/audience-picker.svelte';
	import ChannelPlan from '$lib/components/composer/channel-plan.svelte';
	import SchedulePicker from '$lib/components/composer/schedule-picker.svelte';
	import TagInput from '$lib/components/composer/tag-input.svelte';
	import SenderPanel from '$lib/components/composer/sender-panel.svelte';
	import BlockEditor from '$lib/components/composer/block-editor.svelte';
	import PreviewPane from '$lib/components/composer/preview-pane.svelte';
	import ChecksPanel from '$lib/components/composer/checks-panel.svelte';
	import SendDialog from '$lib/components/composer/send-dialog.svelte';
	import DiscardDialog from '$lib/components/composer/discard-dialog.svelte';

	// ── URL binding: /composer?id=<messageId> · /composer?new=<nonce> ─────────
	const urlId = $derived(page.url.searchParams.get('id'));
	const urlNew = $derived(page.url.searchParams.get('new'));

	const urlFor = (key: string | null) =>
		!key ? `${base}/composer` : key.startsWith('new:') ? `${base}/composer?new=${key.slice(4)}` : `${base}/composer?id=${key}`;

	function defaultMessageId(): string | undefined {
		const open = comms.messages
			.filter((m) => (m.status === 'draft' || m.status === 'in_review') && (m.scheduledAt ?? '9') >= NOW)
			.sort((a, b) => (a.scheduledAt ?? '9').localeCompare(b.scheduledAt ?? '9'));
		return (open[0] ?? comms.messages[0])?.id;
	}

	function route(id: string | null, nw: string | null) {
		const key = id ?? (nw ? `new:${nw}` : null);
		if (!key) {
			const target = composer.loadedKey ?? defaultMessageId() ?? null;
			if (!target) return;
			if (!composer.loadedKey) composer.load(target);
			goto(urlFor(composer.loadedKey ?? target), { replaceState: true, noScroll: true, keepFocus: true });
			return;
		}
		if (key === composer.loadedKey) return;
		if (id && !comms.get(id)) {
			ui.toast({ tone: 'warning', title: 'Message not found', description: 'It may have been deleted. Opening your next draft instead.' });
			goto(urlFor(null), { replaceState: true });
			return;
		}
		composer.guard(
			id ? 'open another message' : 'start a new message',
			() => {
				if (id) composer.load(id);
				else composer.startNew(key);
				composer.pane = 'editor';
			},
			() => goto(urlFor(composer.loadedKey), { replaceState: true, noScroll: true, keepFocus: true })
		);
	}

	$effect(() => {
		const id = urlId;
		const nw = urlNew;
		untrack(() => route(id, nw));
	});

	function openMessage(id: string) {
		goto(`${base}/composer?id=${id}`);
	}
	function newMessage() {
		goto(`${base}/composer?new=${Date.now().toString(36)}`);
	}

	function saveDraft() {
		const wasNew = composer.isNew;
		composer.save();
		if (wasNew && composer.draft) goto(urlFor(composer.draft.id), { replaceState: true, noScroll: true, keepFocus: true });
	}

	function duplicateSent() {
		const d = composer.draft;
		if (!d) return;
		const copy = comms.duplicate(d.id);
		if (copy) {
			comms.update(copy.id, { scheduledAt: null });
			openMessage(copy.id);
		}
	}

	function onkeydown(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
			e.preventDefault();
			if (composer.draft) saveDraft();
		}
	}

	// ── derived UI state ────────────────────────────────────────────────────
	const d = $derived(composer.draft);
	const locked = $derived(d?.status === 'sent' || d?.status === 'cancelled');
	const holding = $derived(sendHold.hold?.messageId === d?.id);
	const issueCount = $derived(composer.failCount + composer.warnCount);

	const panes: { k: Pane; label: string; icon: typeof Eye }[] = [
		{ k: 'editor', label: 'Editor', icon: PenLine },
		{ k: 'preview', label: 'Preview', icon: Eye },
		{ k: 'checks', label: 'Checks', icon: ListChecks }
	];

	const jumps = [
		{ id: 'content', label: 'Content' },
		{ id: 'audience', label: 'Audience' },
		{ id: 'channels', label: 'Channels' },
		{ id: 'schedule', label: 'Schedule' },
		{ id: 'tags', label: 'Tags' },
		{ id: 'sender', label: 'Sender' }
	];
</script>

<svelte:head>
	<title>{d ? `${d.title} · ` : ''}Composer · Cadence</title>
</svelte:head>

<svelte:window {onkeydown} />

{#if d}
	<div class="flex h-full min-h-0 flex-col">
		<!-- Toolbar -->
		<div class="flex shrink-0 flex-wrap items-center gap-2 border-b bg-background px-3 py-2 md:px-4">
			<div class="order-1 flex min-w-0 flex-1 lg:max-w-[380px] lg:flex-none">
				<MessageSwitcher onopen={openMessage} onnew={newMessage} />
			</div>
			<div class="order-3 flex w-full min-w-0 flex-wrap items-center gap-1.5 lg:order-2 lg:w-auto">
				<StatusPill status={d.status} />
				<TierPopover />
				<button
					type="button"
					class="inline-flex h-7 items-center gap-1 rounded-md border border-dashed px-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
					onclick={() => (composer.presetOpen = true)}
					title="Format presets"
				>
					<LayoutTemplate class="size-3.5" />{FORMAT_LABELS[d.format]}
				</button>
				<span class={cn('ml-auto text-[11px] lg:ml-1', composer.dirty ? 'text-amber-700' : 'text-muted-foreground')}>
					{#if composer.dirty}● Unsaved{:else}<span class="inline-flex items-center gap-1"><CircleCheck class="size-3" /> Saved</span>{/if}
				</span>
			</div>
			<div class="order-4 hidden flex-1 lg:block"></div>
			<div class="order-2 flex shrink-0 items-center gap-1.5 lg:order-4">
				<Button variant="outline" size="sm" onclick={saveDraft} title="Save draft (⌘S)" aria-label="Save draft">
					<Save /><span class="hidden sm:inline">Save draft</span>
				</Button>
				{#if locked}
					<Button size="sm" variant="secondary" onclick={duplicateSent}><Copy /> <span class="hidden sm:inline">Duplicate</span></Button>
				{:else}
					<Button size="sm" disabled={holding} onclick={() => (composer.sendOpen = true)}>
						{#if d.scheduledAt}<CalendarClock /><span class="hidden sm:inline">Schedule & Confirm</span><span class="sm:hidden">Schedule</span>{:else}<Send /> Send now{/if}
					</Button>
				{/if}
			</div>
		</div>

		<!-- Mobile pane tabs -->
		<div class="flex shrink-0 border-b bg-background px-3 py-1.5 lg:hidden" role="tablist" aria-label="Composer view">
			<div class="grid w-full grid-cols-3 rounded-lg bg-muted p-0.5">
				{#each panes as p (p.k)}
					<button
						type="button"
						role="tab"
						aria-selected={composer.pane === p.k}
						class={cn('inline-flex h-7 items-center justify-center gap-1.5 rounded-md text-xs font-medium', composer.pane === p.k ? 'bg-background shadow-xs ring-1 ring-border' : 'text-muted-foreground')}
						onclick={() => (composer.pane = p.k)}
					>
						<p.icon class="size-3.5" />{p.label}
						{#if p.k === 'checks' && issueCount}<span class={cn('rounded px-1 text-[10px] tabular-nums', composer.failCount ? 'bg-red-500/10 text-red-700' : 'bg-amber-500/12 text-amber-700')}>{issueCount}</span>{/if}
					</button>
				{/each}
			</div>
		</div>

		<div class="flex min-h-0 flex-1">
			<!-- Editor -->
			<div class={cn('min-w-0 flex-1 overflow-y-auto scrollbar-thin lg:block', composer.pane === 'editor' ? 'block' : 'hidden')}>
				<div class="mx-auto max-w-3xl space-y-4 px-3 py-4 md:px-6 md:py-5">
					{#if locked}
						<div class="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
							<CircleCheck class="size-4" />
							<span class="flex-1">This message was {d.status === 'sent' ? `sent ${d.scheduledAt ? formatDateTime(d.scheduledAt) : ''}` : 'cancelled'}. Edits here won’t change what people received — duplicate it to reuse.</span>
							<Button size="xs" variant="outline" onclick={duplicateSent}><Copy /> Duplicate as draft</Button>
						</div>
					{/if}

					<!-- Basics -->
					<div class="space-y-2">
						<input
							bind:value={d.title}
							class="w-full bg-transparent text-[19px] font-semibold sm:text-[22px] tracking-tight outline-none placeholder:text-muted-foreground/50"
							placeholder="Untitled message"
							aria-label="Message title (internal)"
						/>
						<div class="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
							<label for="subject" class="shrink-0 text-xs font-medium text-muted-foreground">Subject / preview</label>
							<Input id="subject" bind:value={d.subject} placeholder="Shown as the email subject and chat notification" aria-invalid={!d.subject.trim()} />
						</div>
						<nav class="-mx-1 flex gap-1 overflow-x-auto px-1 pt-1 scrollbar-thin" aria-label="Jump to section">
							{#each jumps as j (j.id)}
								<button type="button" class="shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground" onclick={() => document.getElementById(`section-${j.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>{j.label}</button>
							{/each}
						</nav>
					</div>

					<Section id="section-content" title="Content" description="Portable blocks — rendered natively in Slack, Teams and email" icon={Blocks}>
						{#snippet aside()}
							<Button size="xs" variant="ghost" onclick={() => (composer.presetOpen = true)}><LayoutTemplate /> Formats</Button>
						{/snippet}
						<BlockEditor />
					</Section>

					<Section id="section-audience" title="Audience" description="Live from the HRIS directory — suppressions apply automatically" icon={Users}>
						<AudiencePicker />
					</Section>

					<Section id="section-channels" title="Channel plan" description="Deliver natively on each channel, with fallbacks" icon={Radio}>
						<ChannelPlan />
					</Section>

					<Section id="section-schedule" title="Schedule" description="Holiday, weekend, working-hours and collision checks run live" icon={Clock}>
						<SchedulePicker />
					</Section>

					<Section id="section-tags" title="Tags" description="Protected tags raise the confirmation tier" icon={Tags}>
						<TagInput />
					</Section>

					<Section id="section-sender" title="Sender identity" description="Required · always honestly attributed" icon={UserRound}>
						<SenderPanel />
					</Section>
					<div class="h-16 lg:h-4"></div>
				</div>
			</div>

			<!-- Preview / checks -->
			<aside
				class={cn(
					'min-w-0 flex-1 overflow-y-auto border-l bg-surface scrollbar-thin lg:block lg:w-[46%] lg:max-w-[720px] lg:flex-none',
					composer.pane === 'editor' ? 'hidden' : 'block'
				)}
				aria-label="Preview and pre-send checks"
			>
				<div class="sticky top-0 z-10 hidden border-b bg-surface/95 px-4 py-2 backdrop-blur lg:block">
					<div class="inline-flex rounded-lg bg-muted p-0.5" role="tablist" aria-label="Side panel">
						{#each panes.slice(1) as p (p.k)}
							{const on = $derived(p.k === 'checks' ? composer.pane === 'checks' : composer.pane !== 'checks')}
							<button
								type="button"
								role="tab"
								aria-selected={on}
								class={cn('inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-xs font-medium', on ? 'bg-background shadow-xs ring-1 ring-border' : 'text-muted-foreground hover:text-foreground')}
								onclick={() => (composer.pane = p.k)}
							>
								<p.icon class="size-3.5" />{p.label === 'Preview' ? 'Live preview' : 'Pre-send checks'}
								{#if p.k === 'checks' && issueCount}<span class={cn('rounded px-1 text-[10px] tabular-nums', composer.failCount ? 'bg-red-500/10 text-red-700' : 'bg-amber-500/12 text-amber-700')}>{issueCount}</span>{/if}
							</button>
						{/each}
					</div>
				</div>
				<div class="px-3 py-4 md:px-4">
					{#if composer.pane === 'checks'}
						<ChecksPanel />
					{:else}
						<PreviewPane />
					{/if}
				</div>
				<div class="h-16 lg:hidden"></div>
			</aside>
		</div>
	</div>

	<PresetDialog />
	<SendDialog />
	<DiscardDialog />
{:else}
	<div class="flex h-full items-center justify-center text-sm text-muted-foreground">Loading composer…</div>
{/if}
