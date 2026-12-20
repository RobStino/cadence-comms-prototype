<script lang="ts">
	import Monitor from 'lucide-svelte/icons/monitor';
	import Smartphone from 'lucide-svelte/icons/smartphone';
	import TriangleAlert from 'lucide-svelte/icons/triangle-alert';
	import ChevronDown from 'lucide-svelte/icons/chevron-down';
	import Star from 'lucide-svelte/icons/star';
	import Activity from 'lucide-svelte/icons/activity';
	import { base } from '$app/paths';
	import type { MessageBlock } from '$lib/types';
	import { Avatar } from '$lib/components/ui/avatar';
	import { cn } from '$lib/utils';
	import { composer } from './composer.svelte';
	import { plain, renderRich, resolveImage, trackedUrl } from './blocks';
	import OrgLogo from './org-logo.svelte';
	import { attribution, CALLOUT_EMOJI, formatEvent } from './preview-helpers';

	let { blocks }: { blocks: MessageBlock[] } = $props();

	const p = $derived(composer.persona);
	const leader = $derived(composer.leader);
	const s = $derived(composer.draft!.sender);
	const mobile = $derived(composer.teamsMode === 'mobile');
	let picks = $state<Record<string, string | number>>({});

	/** What degrades on Teams mobile (Adaptive Cards v1.2 renderer). */
	const fidelity = $derived.by(() => {
		const out: string[] = [];
		if (blocks.some((b) => b.type === 'rating')) out.push('Rating 1–5 renders as compact choice buttons (no star input on v1.2).');
		const bigPoll = blocks.find((b) => b.type === 'poll' && b.options.length > 3);
		if (bigPoll) out.push('Polls with more than 3 options collapse into a compact dropdown.');
		if (blocks.some((b) => b.type === 'callout')) out.push('Styled callouts lose their coloured container and accent — shown as plain text with an emoji.');
		if (blocks.some((b) => b.type === 'quote')) out.push('Quotes render as italic text without the side rule.');
		return out;
	});

	const calloutStyle = {
		info: 'border-l-sky-500 bg-sky-50',
		warning: 'border-l-amber-500 bg-amber-50',
		success: 'border-l-emerald-500 bg-emerald-50'
	};
	const action = 'inline-flex h-8 items-center justify-center rounded-[4px] border border-zinc-300 bg-white px-3 text-[13px] font-semibold text-zinc-800 hover:bg-zinc-50';
	const primary = 'border-[#5b5fc7] bg-[#5b5fc7] text-white hover:bg-[#4f52b2]';
</script>

<div class="space-y-2.5">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="inline-flex rounded-lg bg-muted p-0.5" role="radiogroup" aria-label="Teams client">
			{#each [{ k: 'desktop', label: 'Desktop', icon: Monitor }, { k: 'mobile', label: 'Mobile', icon: Smartphone }] as o (o.k)}
				<button
					type="button"
					role="radio"
					aria-checked={composer.teamsMode === o.k}
					class={cn('inline-flex h-6 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium', composer.teamsMode === o.k ? 'bg-background shadow-xs ring-1 ring-border' : 'text-muted-foreground')}
					onclick={() => (composer.teamsMode = o.k as 'desktop' | 'mobile')}
				>
					<o.icon class="size-3.5" />{o.label}
				</button>
			{/each}
		</div>
		<span class="text-[11px] text-muted-foreground">Adaptive Card {mobile ? 'v1.2 (mobile fallback)' : 'v1.5'}</span>
	</div>

	{#if fidelity.length}
		<div class={cn('rounded-lg border px-3 py-2 text-xs', mobile ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-amber-200 bg-amber-50/60 text-amber-900')} role="status">
			<div class="flex items-center gap-1.5 font-semibold">
				<TriangleAlert class="size-3.5" /> Fidelity warning · Teams mobile
				{#if !mobile}<button type="button" class="ml-auto font-medium underline underline-offset-2" onclick={() => (composer.teamsMode = 'mobile')}>Preview mobile</button>{/if}
			</div>
			<ul class="mt-1 list-disc space-y-0.5 pl-5">
				{#each fidelity as f (f)}<li>{f}</li>{/each}
			</ul>
			{#if composer.coverage.teamsMobileOnly}<div class="mt-1 opacity-80">{composer.coverage.teamsMobileOnly} recipients use Teams on mobile only.</div>{/if}
		</div>
	{/if}

	<div class={cn('mx-auto overflow-hidden border bg-[#f5f5f5] text-[#242424] shadow-sm', mobile ? 'max-w-[340px] rounded-[28px] border-[6px] border-zinc-800' : 'rounded-xl')}>
		<!-- Teams chrome -->
		{#if mobile}
			<div class="flex items-center justify-between bg-white px-4 pt-2 pb-1 text-[10px] font-semibold"><span>10:30</span><span>5G ▮▮▮</span></div>
		{/if}
		<div class="flex items-center gap-2 border-b bg-white px-3 py-2">
			<span class="inline-flex size-6 items-center justify-center rounded bg-[#5b5fc7] text-[11px] font-bold text-white">C</span>
			<div class="min-w-0">
				<div class="truncate text-[13px] font-semibold">Cadence</div>
				<div class="text-[10px] text-zinc-500">App · Northstar Labs</div>
			</div>
			{#if !mobile}<span class="ml-auto text-[11px] font-semibold text-[#5b5fc7]">Chat</span>{/if}
		</div>

		<div class={cn('p-3', mobile && 'px-2')}>
			<div class="mb-1 flex items-center gap-1.5 text-[11px] text-zinc-500">
				{#if leader}<Avatar name={leader.name} size="xs" />{:else}<OrgLogo class="size-5 rounded" />{/if}
				<span class="font-semibold text-zinc-700">{leader ? leader.name : s.organizationName}</span> via Cadence · 10:30 AM
			</div>
			<!-- Adaptive card -->
			<div class="space-y-3 rounded-md border border-zinc-200 bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
				{#each blocks as b (b.id)}
					{#if b.type === 'headline'}
						<div class={cn('font-bold', b.size === 'lg' ? 'text-[18px]' : 'text-[15px]')}>{plain(b.text, p)}</div>
					{:else if b.type === 'richtext'}
						<div class="rich text-[13.5px] leading-[1.5]">{@html renderRich(b.text, p)}</div>
					{:else if b.type === 'image'}
						{#if b.url}<img src={resolveImage(b.url, base)} alt={b.alt} class="w-full rounded object-cover" />{/if}
						{#if b.caption}<div class="-mt-2 text-[11px] text-zinc-500">{b.caption}</div>{/if}
					{:else if b.type === 'callout'}
						{#if mobile}
							<div class="text-[13.5px]">{CALLOUT_EMOJI[b.tone]}{' '}{#if b.title}<strong>{b.title}</strong>{': '}{/if}{plain(b.text, p)}</div>
						{:else}
							<div class={cn('rounded border-l-4 px-3 py-2', calloutStyle[b.tone])}>
								{#if b.title}<div class="text-[13px] font-bold">{b.title}</div>{/if}
								<div class="rich text-[13px]">{@html renderRich(b.text, p)}</div>
							</div>
						{/if}
					{:else if b.type === 'quote'}
						{#if mobile}
							<div class="text-[13.5px] italic">“{plain(b.text, p)}” — {b.attribution}</div>
						{:else}
							<div class="border-l-[3px] border-[#5b5fc7] pl-3 text-[13.5px] italic">“{plain(b.text, p)}”<div class="text-[12px] text-zinc-500 not-italic">— {b.attribution}</div></div>
						{/if}
					{:else if b.type === 'button'}
						<a href={b.url} onclick={(e) => e.preventDefault()} class={cn(action, 'w-full', b.style === 'primary' && primary)} title={b.tracked ? `Tracked: ${trackedUrl(b.url, b.id)}` : b.url}>
							{b.label}{#if b.tracked}<Activity class="ml-1.5 size-3 opacity-70" />{/if}
						</a>
					{:else if b.type === 'link'}
						<div><a href={b.url} onclick={(e) => e.preventDefault()} class="inline-flex items-center gap-1 text-[13.5px] text-[#5b5fc7] hover:underline" title={b.tracked ? `Tracked: ${trackedUrl(b.url, b.id)}` : b.url}>{b.label}{#if b.tracked}<Activity class="size-3 opacity-60" />{/if}</a></div>
					{:else if b.type === 'divider'}
						<hr class="border-zinc-200" />
					{:else if b.type === 'acknowledge'}
						<div class="text-[13.5px]">{plain(b.prompt, p)}</div>
						{#if picks[b.id]}
							<div class="rounded bg-emerald-50 px-2 py-1 text-[12px] text-emerald-800">✓ Acknowledged — thanks, {p.firstName}</div>
						{:else}
							<button type="button" class={cn(action, primary, 'w-full')} onclick={() => (picks[b.id] = 1)}>{b.label}</button>
						{/if}
					{:else if b.type === 'poll'}
						<div class="text-[13.5px] font-semibold">{plain(b.question, p)}</div>
						{#if mobile && b.options.length > 3}
							<label class="flex h-8 items-center justify-between rounded border border-zinc-300 bg-white px-2 text-[13px]">
								<select class="w-full appearance-none bg-transparent outline-none" aria-label="Poll choice (compact)" value={picks[b.id] ?? ''} onchange={(e) => (picks[b.id] = Number(e.currentTarget.value))}>
									<option value="" disabled>Select an option</option>
									{#each b.options as o, i (i)}<option value={i}>{o}</option>{/each}
								</select>
								<ChevronDown class="size-3.5 shrink-0" />
							</label>
						{:else}
							<div class="space-y-1">
								{#each b.options as o, i (i)}
									<label class="flex items-center gap-2 text-[13px]">
										<input type="radio" name={`teams-${b.id}`} checked={picks[b.id] === i} onchange={() => (picks[b.id] = i)} class="accent-[#5b5fc7]" />{o}
									</label>
								{/each}
							</div>
						{/if}
						<button type="button" class={cn(action, 'w-full')} onclick={() => picks[b.id] === undefined && (picks[b.id] = 0)}>{picks[b.id] !== undefined ? 'Vote recorded ✓' : 'Submit vote'}</button>
					{:else if b.type === 'rating'}
						<div class="text-[13.5px] font-semibold">{plain(b.question, p)}</div>
						{#if mobile}
							<div class="flex flex-wrap gap-1">
								{#each [1, 2, 3, 4, 5] as n (n)}
									<button type="button" class={cn('h-7 min-w-8 rounded border border-zinc-300 px-2 text-[12px]', picks[b.id] === n && 'border-[#5b5fc7] bg-[#5b5fc7] text-white')} onclick={() => (picks[b.id] = n)}>{n}</button>
								{/each}
							</div>
							<div class="text-[11px] text-zinc-500">1 = {b.lowLabel}, 5 = {b.highLabel}</div>
						{:else}
							<div class="flex items-center gap-1">
								{#each [1, 2, 3, 4, 5] as n (n)}
									<button type="button" aria-label={`${n} stars`} onclick={() => (picks[b.id] = n)}>
										<Star class={cn('size-6', Number(picks[b.id] ?? 0) >= n ? 'fill-amber-400 text-amber-400' : 'text-zinc-300')} />
									</button>
								{/each}
								<span class="ml-2 text-[11px] text-zinc-500">{picks[b.id] ? `${picks[b.id]} / 5` : `${b.lowLabel} → ${b.highLabel}`}</span>
							</div>
						{/if}
					{:else if b.type === 'rsvp'}
						<div>
							<div class="text-[14px] font-semibold">{b.eventTitle}</div>
							<div class="text-[12px] text-zinc-600">{formatEvent(b.eventDate)}</div>
							<div class="text-[12px] text-zinc-600">{b.eventLocation}</div>
						</div>
						<div class={cn('grid gap-1.5', mobile ? 'grid-cols-1' : 'grid-cols-3')}>
							{#each ['Yes', 'Maybe', 'No'] as r (r)}
								<button type="button" class={cn(action, picks[b.id] === r && primary)} onclick={() => (picks[b.id] = r)}>{r}</button>
							{/each}
						</div>
					{/if}
				{/each}
				<div class="border-t pt-2 text-[10.5px] text-zinc-500">{attribution(leader)} · Replies go to {composer.replyTarget}</div>
			</div>
		</div>
	</div>
</div>
