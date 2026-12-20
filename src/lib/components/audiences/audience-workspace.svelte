<script lang="ts">
	import ArrowLeft from 'lucide-svelte/icons/arrow-left';
	import Copy from 'lucide-svelte/icons/copy';
	import Trash from 'lucide-svelte/icons/trash-2';
	import Undo from 'lucide-svelte/icons/undo-2';
	import Save from 'lucide-svelte/icons/save';
	import ShieldCheck from 'lucide-svelte/icons/shield-check';
	import Lock from 'lucide-svelte/icons/lock';
	import UserX from 'lucide-svelte/icons/user-x';
	import AlertTriangle from 'lucide-svelte/icons/triangle-alert';
	import { getEmployee } from '$lib/data/employees';
	import { formatDay } from '$lib/data/dates';
	import { Avatar } from '$lib/components/ui/avatar';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Switch } from '$lib/components/ui/switch';
	import { Kbd } from '$lib/components/ui/kbd';
	import * as Dialog from '$lib/components/ui/dialog';
	import RuleGroup from './rule-group.svelte';
	import StaticListEditor from './static-list-editor.svelte';
	import CombinedEditor from './combined-editor.svelte';
	import CountSummary from './count-summary.svelte';
	import MissingDataCallout from './missing-data-callout.svelte';
	import ReachabilityCard from './reachability-card.svelte';
	import SuppressionsCard from './suppressions-card.svelte';
	import MemberPreview from './member-preview.svelte';
	import GovernanceBanner from './governance-banner.svelte';
	import { KIND_META } from './shared';
	import { workspace } from './workspace.svelte';
	import { cn } from '$lib/utils';

	const draft = $derived(workspace.draft!);
	const result = $derived(workspace.result!);
	const meta = $derived(KIND_META[draft.kind]);
	const owner = $derived(getEmployee(draft.ownerId));
	const draftSize = $derived(result.recipientIds.length);

	let confirmOpen = $state(false);
	let deleteOpen = $state(false);

	function requestSave() {
		if (!workspace.dirty) return;
		if (workspace.dependents.length && draftSize !== workspace.savedSize) confirmOpen = true;
		else workspace.save();
	}

	function onKeydown(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
			e.preventDefault();
			requestSave();
		}
	}

	const segBtn = 'h-7 px-2.5 text-xs font-medium rounded-[5px] transition-colors';
</script>

<svelte:window onkeydown={onKeydown} />

<div class="flex min-h-full flex-col">
	<!-- Header -->
	<div class="sticky top-0 z-10 border-b bg-background/95 px-4 py-3 backdrop-blur md:px-6">
		<div class="flex flex-wrap items-start gap-3">
			<Button variant="ghost" size="icon-sm" class="-ml-1 lg:hidden" onclick={() => (workspace.mobileDetail = false)} aria-label="Back to library">
				<ArrowLeft />
			</Button>
			<div class="min-w-0 flex-1">
				<div class="mb-1 flex flex-wrap items-center gap-1.5">
					<span class={cn('inline-flex items-center gap-1 rounded border px-1.5 py-px text-[11px] font-medium', meta.tone)}>
						<meta.icon class="size-3" />
						{meta.label}
					</span>
					{#if draft.approved}
						<Badge variant="success"><ShieldCheck /> Approved</Badge>
					{:else}
						<Badge variant="muted">Custom · not yet approved</Badge>
					{/if}
					{#if draft.sensitive}<Badge variant="warning"><Lock /> Sensitive</Badge>{/if}
					{#if workspace.dirty}<Badge variant="outline" class="border-amber-300 text-amber-700">Unsaved changes</Badge>{/if}
				</div>
				<input
					bind:value={draft.name}
					aria-label="Audience name"
					class="w-full rounded-md bg-transparent text-[17px] font-semibold tracking-tight outline-none focus-visible:bg-surface focus-visible:ring-1 focus-visible:ring-ring/40"
				/>
				<input
					bind:value={draft.description}
					aria-label="Description"
					placeholder="Add a description so others know when to use this audience…"
					class="w-full rounded-md bg-transparent text-[13px] text-muted-foreground outline-none placeholder:text-muted-foreground/60 focus-visible:bg-surface focus-visible:ring-1 focus-visible:ring-ring/40"
				/>
				{#if owner}
					<div class="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
						<Avatar name={owner.name} size="xs" />
						Owned by <span class="font-medium text-foreground">{owner.name}</span> · updated {formatDay(draft.updatedAt.slice(0, 10), { year: true })}
					</div>
				{/if}
			</div>
			<div class="flex flex-wrap items-center gap-1.5">
				<Button variant="ghost" size="sm" onclick={() => workspace.duplicate()}><Copy /> <span class="hidden sm:inline">Duplicate</span></Button>
				{#if !draft.approved}
					<Button
						variant="ghost"
						size="sm"
						class="text-red-600 hover:text-red-700"
						disabled={workspace.dependents.length > 0}
						title={workspace.dependents.length ? 'In use by upcoming messages' : 'Delete audience'}
						onclick={() => (deleteOpen = true)}><Trash /></Button
					>
				{/if}
				<Button variant="outline" size="sm" disabled={!workspace.dirty} onclick={() => workspace.discard()}><Undo /> Discard</Button>
				<Button size="sm" disabled={!workspace.dirty} onclick={requestSave}>
					<Save /> Save <Kbd class="hidden border-white/20 bg-white/10 text-primary-foreground/80 sm:inline-flex">⌘S</Kbd>
				</Button>
			</div>
		</div>
	</div>

	<div class="space-y-4 p-4 md:p-6">
		<GovernanceBanner name={draft.name} items={workspace.dependents} dirty={workspace.dirty} savedSize={workspace.savedSize} {draftSize} />

		<div class="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
			<!-- Definition -->
			<div class="min-w-0 space-y-4">
				<section class="rounded-lg border bg-background">
					<div class="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
						<div>
							<h2 class="text-xs font-medium">
								{draft.kind === 'dynamic' ? 'Segment rules' : draft.kind === 'static' ? 'Hand-picked members' : 'Combine audiences'}
							</h2>
							<p class="text-[11px] text-muted-foreground">
								{draft.kind === 'dynamic'
									? 'Evaluated live against Workday. Use AND / OR / NOT groups and nest as deep as you need.'
									: draft.kind === 'static'
										? 'A fixed list. People stay on it even if their HRIS attributes change.'
										: 'Applied top to bottom. Counts show people after each step (before global suppressions).'}
							</p>
						</div>
					</div>

					<div class="space-y-3 p-3">
						<div class="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-surface/60 px-2.5 py-2">
							<div class="flex items-center gap-2 text-xs">
								<UserX class="size-3.5 text-muted-foreground" />
								<span><span class="font-medium">Non-employees</span> <span class="text-muted-foreground">— contractors & interns</span></span>
							</div>
							<div class="inline-flex rounded-md border bg-background p-0.5" role="radiogroup" aria-label="Non-employees">
								<button
									type="button"
									role="radio"
									aria-checked={!draft.includeNonEmployees}
									class={cn(segBtn, !draft.includeNonEmployees ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
									onclick={() => (draft.includeNonEmployees = false)}>Exclude</button
								>
								<button
									type="button"
									role="radio"
									aria-checked={draft.includeNonEmployees}
									class={cn(segBtn, draft.includeNonEmployees ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
									onclick={() => (draft.includeNonEmployees = true)}>Include</button
								>
							</div>
						</div>

						{#if draft.kind === 'dynamic' && draft.rules}
							<RuleGroup group={draft.rules} />
						{:else if draft.kind === 'static'}
							<StaticListEditor audience={draft} />
						{:else if draft.kind === 'combined' && draft.combination}
							<CombinedEditor audience={draft} />
						{/if}

						<label class="flex cursor-pointer items-center justify-between gap-2 px-0.5 pt-1 text-xs">
							<span class="flex items-center gap-1.5">
								<Lock class="size-3.5 text-muted-foreground" />
								Sensitive audience
								<span class="text-muted-foreground">— messages require verified approval (Tier 3+)</span>
							</span>
							<Switch bind:checked={draft.sensitive} />
						</label>
					</div>
				</section>

				<MissingDataCallout audience={draft} {result} />
			</div>

			<!-- Insights -->
			<aside class="min-w-0 space-y-4 xl:sticky xl:top-[132px] xl:self-start">
				<CountSummary {result} savedSize={workspace.savedSize} dirty={workspace.dirty} />
				<ReachabilityCard {result} />
				<SuppressionsCard {result} />
			</aside>
		</div>

		<MemberPreview audience={draft} {result} />
	</div>
</div>

<Dialog.Root bind:open={confirmOpen}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title class="flex items-center gap-2"><AlertTriangle class="size-4 text-amber-600" /> Change recipients of scheduled messages?</Dialog.Title>
			<Dialog.Description>
				Saving “{draft.name}” changes its audience from <strong>{workspace.savedSize}</strong> to <strong>{draftSize}</strong> people.
				{workspace.dependents.length} upcoming {workspace.dependents.length === 1 ? 'message' : 'messages'} will go to the new membership.
			</Dialog.Description>
		</Dialog.Header>
		<ul class="max-h-48 divide-y overflow-y-auto rounded-md border text-xs scrollbar-thin">
			{#each workspace.dependents as { message } (message.id)}
				<li class="px-2.5 py-1.5">{message.title}</li>
			{/each}
		</ul>
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (confirmOpen = false)}>Keep editing</Button>
			<Button
				onclick={() => {
					workspace.save();
					confirmOpen = false;
				}}>Save & update {workspace.dependents.length} messages</Button
			>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={deleteOpen}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>Delete “{draft.name}”?</Dialog.Title>
			<Dialog.Description>This custom audience isn’t used by any upcoming messages. This can’t be undone.</Dialog.Description>
		</Dialog.Header>
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (deleteOpen = false)}>Cancel</Button>
			<Button
				variant="destructive"
				onclick={() => {
					deleteOpen = false;
					workspace.remove();
				}}>Delete audience</Button
			>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
