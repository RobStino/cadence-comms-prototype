<script lang="ts">
	import Activity from 'lucide-svelte/icons/activity';
	import Hash from 'lucide-svelte/icons/hash';
	import Search from 'lucide-svelte/icons/search';
	import { base } from '$app/paths';
	import type { MessageBlock } from '$lib/types';
	import { Avatar } from '$lib/components/ui/avatar';
	import { cn } from '$lib/utils';
	import { composer } from './composer.svelte';
	import { plain, renderRich, resolveImage, trackedUrl } from './blocks';
	import OrgLogo from './org-logo.svelte';
	import { attribution, CALLOUT_EMOJI, formatEvent, seedVotes } from './preview-helpers';

	let { blocks }: { blocks: MessageBlock[] } = $props();

	const p = $derived(composer.persona);
	const leader = $derived(composer.leader);
	const s = $derived(composer.draft!.sender);
	let picks = $state<Record<string, string | number>>({});
	const btn = 'inline-flex h-7 items-center rounded-[4px] border border-zinc-300 bg-white px-3 text-[13px] font-semibold text-zinc-800 hover:bg-zinc-50';
</script>

<div class="overflow-hidden rounded-xl border bg-white text-[#1d1c1d] shadow-sm">
	<div class="flex items-center gap-2 bg-[#3F0E40] px-3 py-1.5 text-white">
		<span class="text-[12px] font-bold">Northstar Labs</span>
		<span class="mx-auto hidden w-56 items-center gap-1.5 rounded-md bg-white/15 px-2 py-0.5 text-[11px] text-white/70 sm:flex"><Search class="size-3" /> Search Northstar Labs</span>
	</div>
	<div class="flex items-center gap-1.5 border-b px-3 py-2 text-[13px] font-bold">
		<Hash class="size-3.5" /> company-announcements
		<span class="ml-auto text-[11px] font-normal text-zinc-500">DM fallback: Cadence app</span>
	</div>

	<div class="flex gap-2.5 px-3 py-3 hover:bg-zinc-50/70">
		{#if leader}<Avatar name={leader.name} size="lg" class="rounded-md" />{:else}<OrgLogo class="size-10 rounded-md" />{/if}
		<div class="min-w-0 flex-1">
			<div class="flex flex-wrap items-baseline gap-1.5">
				<span class="text-[14px] font-extrabold">{leader ? leader.name : s.organizationName}</span>
				<span class="rounded-[3px] bg-zinc-200 px-1 text-[10px] font-bold text-zinc-600">APP</span>
				<span class="text-[11px] text-zinc-500">10:30 AM</span>
			</div>
			{#if leader}<div class="text-[11px] text-zinc-500">via Cadence · on behalf of {leader.name}</div>{/if}

			<div class="mt-1.5">
				<div class="space-y-2.5 border-l-[3px] border-indigo-500 pl-3">
					{#each blocks as b (b.id)}
						{#if b.type === 'headline'}
							<div class={cn('font-extrabold', b.size === 'lg' ? 'text-[17px]' : 'text-[15px]')}>{plain(b.text, p)}</div>
						{:else if b.type === 'richtext'}
							<div class="rich text-[14px] leading-[1.45]">{@html renderRich(b.text, p)}</div>
						{:else if b.type === 'image'}
							<figure>
								{#if b.caption}<figcaption class="mb-1 text-[12px] text-zinc-500">{b.caption}</figcaption>{/if}
								{#if b.url}<img src={resolveImage(b.url, base)} alt={b.alt} class="max-h-56 w-full max-w-md rounded-md border object-cover" />{/if}
							</figure>
						{:else if b.type === 'callout'}
							<div class="text-[14px] leading-[1.45]">
								<span>{CALLOUT_EMOJI[b.tone]}</span>
								{#if b.title}<strong>{b.title}</strong>{' — '}{/if}<span class="rich inline">{@html renderRich(b.text, p).replace(/^<p>|<\/p>$/g, '')}</span>
							</div>
						{:else if b.type === 'quote'}
							<blockquote class="border-l-4 border-zinc-300 pl-3 text-[14px] text-zinc-700">
								{plain(b.text, p)}<div class="mt-0.5 text-[12px] text-zinc-500">— {b.attribution}</div>
							</blockquote>
						{:else if b.type === 'button'}
							<div><a
								href={b.tracked ? trackedUrl(b.url, b.id) : b.url}
								onclick={(e) => e.preventDefault()}
								class={cn(btn, b.style === 'primary' && 'border-[#007a5a] bg-[#007a5a] text-white hover:bg-[#148567]')}
								title={b.tracked ? `Tracked link → ${b.url}` : b.url}
							>
								{b.label}
								{#if b.tracked}<Activity class="ml-1.5 size-3 opacity-70" />{/if}
							</a></div>
						{:else if b.type === 'link'}
							<div><a href={b.url} onclick={(e) => e.preventDefault()} class="inline-flex items-center gap-1 text-[14px] text-[#1264a3] hover:underline" title={b.tracked ? `Tracked: ${trackedUrl(b.url, b.id)}` : b.url}>
								{b.label}
								{#if b.tracked}<Activity class="size-3 opacity-60" />{/if}
							</a></div>
						{:else if b.type === 'divider'}
							<hr class="border-zinc-200" />
						{:else if b.type === 'acknowledge'}
							<div class="text-[14px]">{plain(b.prompt, p)}</div>
							{#if picks[b.id]}
								<div class="text-[13px] text-zinc-600">✅ <strong>You</strong> acknowledged · just now</div>
							{:else}
								<button type="button" class={cn(btn, 'border-[#007a5a] bg-[#007a5a] text-white hover:bg-[#148567]')} onclick={() => (picks[b.id] = 1)}>{b.label}</button>
							{/if}
						{:else if b.type === 'poll'}
							{const votes = $derived(seedVotes(b))}
							{const total = $derived(votes.reduce((x, y) => x + y, 0) + (picks[b.id] !== undefined ? 1 : 0))}
							<div class="text-[14px] font-bold">{plain(b.question, p)}</div>
							<div class="space-y-1.5">
								{#each b.options as o, i (i)}
									{const n = $derived(votes[i]! + (picks[b.id] === i ? 1 : 0))}
									<div class="flex items-center gap-2">
										<div class="min-w-0 flex-1">
											<div class="text-[13px]">{o}</div>
											{#if picks[b.id] !== undefined}
												<div class="mt-0.5 flex items-center gap-1.5">
													<div class="h-1.5 flex-1 rounded bg-zinc-100"><div class="h-full rounded bg-[#1264a3]" style:width={`${(n / total) * 100}%`}></div></div>
													<span class="w-8 text-right text-[11px] text-zinc-500 tabular-nums">{n}</span>
												</div>
											{/if}
										</div>
										<button type="button" class={cn(btn, 'h-6 px-2 text-[12px]', picks[b.id] === i && 'border-[#1264a3] text-[#1264a3]')} onclick={() => (picks[b.id] = i)}>{picks[b.id] === i ? 'Voted' : 'Vote'}</button>
									</div>
								{/each}
							</div>
							<div class="text-[11px] text-zinc-500">{b.anonymous ? 'Anonymous poll' : 'Responses visible to comms team'} · {total} votes</div>
						{:else if b.type === 'rating'}
							<div class="text-[14px] font-bold">{plain(b.question, p)}</div>
							<div class="flex flex-wrap gap-1.5">
								{#each [1, 2, 3, 4, 5] as n (n)}
									<button type="button" class={cn(btn, 'w-9 justify-center px-0', picks[b.id] === n && 'border-[#007a5a] bg-[#007a5a] text-white')} onclick={() => (picks[b.id] = n)}>{n}</button>
								{/each}
							</div>
							<div class="flex justify-between text-[11px] text-zinc-500"><span>1 · {b.lowLabel}</span><span>5 · {b.highLabel}</span></div>
						{:else if b.type === 'rsvp'}
							<div class="rounded-md border p-2.5">
								<div class="text-[14px] font-bold">📅 {b.eventTitle}</div>
								<div class="text-[13px] text-zinc-600">{formatEvent(b.eventDate)} · {b.eventLocation}</div>
								<div class="mt-2 flex flex-wrap gap-1.5">
									{#each ['Yes', 'Maybe', 'No'] as r (r)}
										<button type="button" class={cn(btn, picks[b.id] === r && (r === 'Yes' ? 'border-[#007a5a] bg-[#007a5a] text-white' : 'border-zinc-800 bg-zinc-800 text-white'))} onclick={() => (picks[b.id] = r)}>{r}</button>
									{/each}
								</div>
								{#if picks[b.id]}<div class="mt-1.5 text-[12px] text-zinc-500">You responded <strong>{picks[b.id]}</strong> · added to your calendar</div>{/if}
							</div>
						{/if}
					{/each}
				</div>
			</div>
			<div class="mt-2.5 text-[11px] text-zinc-500">
				{attribution(leader)} · Replies go to {composer.replyTarget}
			</div>
		</div>
	</div>
</div>
