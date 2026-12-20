<script lang="ts">
	import Hash from 'lucide-svelte/icons/hash';
	import UsersRound from 'lucide-svelte/icons/users-round';
	import Mail from 'lucide-svelte/icons/mail';
	import Columns3 from 'lucide-svelte/icons/columns-3';
	import Split from 'lucide-svelte/icons/split';
	import type { ChannelKey } from '$lib/types';
	import { cn } from '$lib/utils';
	import { composer } from './composer.svelte';
	import { PERSONAS, visibleFor } from './blocks';
	import SlackPreview from './slack-preview.svelte';
	import TeamsPreview from './teams-preview.svelte';
	import EmailPreview from './email-preview.svelte';

	const tabs: { k: ChannelKey; label: string; icon: typeof Hash }[] = [
		{ k: 'slack', label: 'Slack', icon: Hash },
		{ k: 'teams', label: 'Teams', icon: UsersRound },
		{ k: 'email', label: 'Email', icon: Mail }
	];

	const blocks = $derived((composer.draft?.blocks ?? []).filter((b) => visibleFor(b, composer.variant)));
	const shown = $derived(composer.compare ? tabs.map((t) => t.k) : [composer.previewChannel]);
</script>

<div class="space-y-3">
	<!-- Channel tabs -->
	<div class="flex flex-wrap items-center gap-2">
		<div class="inline-flex rounded-lg bg-muted p-0.5" role="tablist" aria-label="Preview channel">
			{#each tabs as t (t.k)}
				<button
					type="button"
					role="tab"
					aria-selected={!composer.compare && composer.previewChannel === t.k}
					class={cn(
						'inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium',
						!composer.compare && composer.previewChannel === t.k ? 'bg-background shadow-xs ring-1 ring-border' : 'text-muted-foreground hover:text-foreground'
					)}
					onclick={() => {
						composer.previewChannel = t.k;
						composer.compare = false;
					}}
				>
					<t.icon class="size-3.5" />{t.label}
					{#if !composer.draft?.channelPlan[t.k]}<span class="text-[10px] opacity-60">(off)</span>{/if}
				</button>
			{/each}
		</div>
		<button
			type="button"
			class={cn('hidden h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium xl:inline-flex', composer.compare ? 'border-foreground/25 bg-accent' : 'text-muted-foreground hover:bg-accent')}
			aria-pressed={composer.compare}
			onclick={() => (composer.compare = !composer.compare)}
			title="Show every channel at once — updates live as you type"
		>
			<Columns3 class="size-3.5" /> All channels
		</button>
	</div>

	<!-- Personalization controls -->
	<div class="flex flex-wrap items-center gap-2 rounded-lg border bg-surface px-2.5 py-2 text-xs">
		<label class="flex min-w-0 items-center gap-1.5">
			<span class="shrink-0 text-muted-foreground">Preview as</span>
			<select
				class="h-7 min-w-0 rounded-md border bg-background px-1.5 text-xs font-medium"
				value={composer.personaId}
				onchange={(e) => composer.setPersona(e.currentTarget.value)}
				aria-label="Preview as person"
			>
				{#each PERSONAS as p (p.id)}
					<option value={p.id}>{p.name} · {p.team}, {p.location}{p.isManager ? ' · Manager' : ''}</option>
				{/each}
			</select>
		</label>
		<div class="flex items-center gap-1.5">
			<Split class="size-3.5 text-muted-foreground" />
			<div class="inline-flex rounded-md bg-muted p-0.5" role="radiogroup" aria-label="Segment variant">
				<button type="button" role="radio" aria-checked={composer.variant === 'non_managers'} class={cn('h-6 rounded px-2 text-[11px] font-medium', composer.variant === 'non_managers' ? 'bg-background text-teal-700 shadow-xs ring-1 ring-border' : 'text-muted-foreground')} onclick={() => (composer.variant = 'non_managers')}>
					All recipients
				</button>
				<button type="button" role="radio" aria-checked={composer.variant === 'managers'} class={cn('h-6 rounded px-2 text-[11px] font-medium', composer.variant === 'managers' ? 'bg-background text-violet-700 shadow-xs ring-1 ring-border' : 'text-muted-foreground')} onclick={() => (composer.variant = 'managers')}>
					Managers variant <span class="tabular-nums opacity-70">{composer.managerCount}</span>
				</button>
			</div>
		</div>
		{#if !composer.hasVariants}
			<span class="text-[11px] text-muted-foreground">No tailored blocks yet — use a block’s “Everyone” chip to add a managers variant.</span>
		{/if}
	</div>

	<div class={cn('space-y-5', composer.compare && 'xl:space-y-6')}>
		{#each shown as ch (ch)}
			<div>
				{#if composer.compare}<div class="mb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{tabs.find((t) => t.k === ch)?.label}</div>{/if}
				{#if blocks.length === 0}
					<div class="rounded-xl border border-dashed p-8 text-center text-xs text-muted-foreground">Add blocks to see the {ch} preview</div>
				{:else if ch === 'slack'}
					<SlackPreview {blocks} />
				{:else if ch === 'teams'}
					<TeamsPreview {blocks} />
				{:else}
					<EmailPreview {blocks} />
				{/if}
			</div>
		{/each}
	</div>
</div>
