<script lang="ts">
	import Activity from 'lucide-svelte/icons/activity';
	import Reply from 'lucide-svelte/icons/reply';
	import Archive from 'lucide-svelte/icons/archive';
	import { base } from '$app/paths';
	import type { MessageBlock } from '$lib/types';
	import { Avatar } from '$lib/components/ui/avatar';
	import SimpleTooltip from '$lib/components/ui/tooltip/simple-tooltip.svelte';
	import { cn } from '$lib/utils';
	import { composer } from './composer.svelte';
	import { plain, renderRich, resolveImage, trackedUrl } from './blocks';
	import OrgLogo from './org-logo.svelte';
	import { attribution, formatEvent } from './preview-helpers';

	let { blocks }: { blocks: MessageBlock[] } = $props();

	const d = $derived(composer.draft!);
	const p = $derived(composer.persona);
	const leader = $derived(composer.leader);
	const fromName = $derived(leader ? `${leader.name} (via Northstar Comms)` : d.sender.organizationName);
	const replyTo = $derived(d.sender.replyRouting === 'no_reply' ? 'noreply@northstarlabs.com' : composer.replyTarget);
	const toAddr = $derived(`${p.name.toLowerCase().replace(/[^a-z ]/g, '').replace(' ', '.')}@northstarlabs.com`);
	const audienceName = $derived(composer.audience?.name ?? 'this audience');
	const cta = 'inline-block rounded-md px-4 py-2 text-[14px] font-semibold no-underline';
</script>

{#snippet tracked(url: string, id: string, on: boolean)}
	{#if on}
		<SimpleTooltip text={`Tracked link · ${trackedUrl(url, id)} → ${url}`}>
			{#snippet children(props)}
				<span {...props} class="ml-1 inline-flex cursor-help align-middle text-zinc-400" aria-label="Tracked link" role="img"><Activity class="size-3" /></span>
			{/snippet}
		</SimpleTooltip>
	{/if}
{/snippet}

<div class="overflow-hidden rounded-xl border bg-white shadow-sm">
	<div class="flex items-center gap-1.5 border-b bg-zinc-50 px-3 py-2">
		<span class="size-2.5 rounded-full bg-zinc-300"></span><span class="size-2.5 rounded-full bg-zinc-300"></span><span class="size-2.5 rounded-full bg-zinc-300"></span>
		<span class="ml-auto flex items-center gap-2 text-zinc-400"><Reply class="size-3.5" /><Archive class="size-3.5" /></span>
	</div>
	<div class="space-y-1 border-b px-4 py-3 text-[12.5px]">
		<div class="text-[16px] font-semibold text-zinc-900">{d.subject || '(no subject)'}</div>
		<div class="flex items-center gap-2 pt-1">
			{#if leader}<Avatar name={leader.name} size="sm" />{:else}<OrgLogo class="size-6 rounded-md" />{/if}
			<div class="min-w-0 leading-tight">
				<div class="truncate"><span class="font-semibold text-zinc-900">{fromName}</span> <span class="text-zinc-500">&lt;comms@northstarlabs.com&gt;</span></div>
				<div class="truncate text-zinc-500">to {toAddr}</div>
			</div>
		</div>
		<div class="grid grid-cols-[64px_1fr] gap-x-2 pt-1 text-zinc-500">
			<span>Reply-To</span><span class="truncate text-zinc-700">{replyTo}</span>
		</div>
	</div>

	<div class="bg-zinc-100 px-2 py-4 sm:px-6">
		<div class="mx-auto max-w-[560px] rounded-md bg-white px-5 py-6 text-[15px] leading-[1.6] text-zinc-800 shadow-[0_1px_2px_rgba(0,0,0,0.05)] sm:px-8">
			<div class="mb-5 flex items-center gap-2 border-b pb-4">
				<OrgLogo class="size-7 rounded-md" />
				<span class="text-[13px] font-semibold text-zinc-900">Northstar Labs</span>
				<span class="ml-auto text-[11px] text-zinc-400">Internal</span>
			</div>
			<div class="space-y-4">
				{#each blocks as b (b.id)}
					{#if b.type === 'headline'}
						<h1 class={cn('leading-tight font-bold text-zinc-900', b.size === 'lg' ? 'text-[24px]' : 'text-[19px]')}>{plain(b.text, p)}</h1>
					{:else if b.type === 'richtext'}
						<div class="rich">{@html renderRich(b.text, p)}</div>
					{:else if b.type === 'image'}
						<figure>
							{#if b.url}<img src={resolveImage(b.url, base)} alt={b.alt} class="w-full rounded" />{/if}
							{#if b.caption}<figcaption class="mt-1 text-center text-[12px] text-zinc-500">{b.caption}</figcaption>{/if}
						</figure>
					{:else if b.type === 'callout'}
						<div class={cn('rounded-md border px-4 py-3 text-[14px]', b.tone === 'info' ? 'border-sky-200 bg-sky-50' : b.tone === 'warning' ? 'border-amber-200 bg-amber-50' : 'border-emerald-200 bg-emerald-50')}>
							{#if b.title}<div class="font-semibold">{b.title}</div>{/if}
							<div class="rich">{@html renderRich(b.text, p)}</div>
						</div>
					{:else if b.type === 'quote'}
						<blockquote class="border-l-4 border-indigo-200 pl-4 text-[16px] text-zinc-700 italic">“{plain(b.text, p)}”<div class="mt-1 text-[13px] text-zinc-500 not-italic">— {b.attribution}</div></blockquote>
					{:else if b.type === 'button'}
						<div>
							<a href={b.url} onclick={(e) => e.preventDefault()} class={cn(cta, b.style === 'primary' ? 'bg-indigo-600 text-white' : 'border border-zinc-300 text-zinc-800')}>{b.label}</a>{@render tracked(b.url, b.id, b.tracked)}
						</div>
					{:else if b.type === 'link'}
						<div><a href={b.url} onclick={(e) => e.preventDefault()} class="text-indigo-700 underline underline-offset-2">{b.label}</a>{@render tracked(b.url, b.id, b.tracked)}</div>
					{:else if b.type === 'divider'}
						<hr class="border-zinc-200" />
					{:else if b.type === 'acknowledge'}
						<div class="rounded-md border border-zinc-200 p-4 text-center">
							<div class="text-[14px]">{plain(b.prompt, p)}</div>
							<a href="#ack" onclick={(e) => e.preventDefault()} class={cn(cta, 'mt-2 bg-indigo-600 text-white')}>{b.label}</a>
							<div class="mt-1.5 text-[11px] text-zinc-400">Opens a one-click confirmation page</div>
						</div>
					{:else if b.type === 'poll'}
						<div class="rounded-md border border-zinc-200 p-4">
							<div class="mb-2 font-semibold">{plain(b.question, p)}</div>
							<div class="space-y-1.5">
								{#each b.options as o, i (i)}
									<a href="#vote" onclick={(e) => e.preventDefault()} class="block rounded-md border border-zinc-300 px-3 py-1.5 text-[14px] text-zinc-800 hover:border-indigo-400">{o}</a>
								{/each}
							</div>
							<div class="mt-2 text-[11px] text-zinc-400">One click records your vote{b.anonymous ? ' anonymously' : ''}</div>
						</div>
					{:else if b.type === 'rating'}
						<div class="rounded-md border border-zinc-200 p-4">
							<div class="mb-2 font-semibold">{plain(b.question, p)}</div>
							<table class="w-full border-separate border-spacing-1"><tbody><tr>
								{#each [1, 2, 3, 4, 5] as n (n)}
									<td><a href="#rate" onclick={(e) => e.preventDefault()} class="block rounded border border-zinc-300 py-1.5 text-center text-[14px] font-semibold text-zinc-800">{n}</a></td>
								{/each}
							</tr></tbody></table>
							<div class="flex justify-between text-[11px] text-zinc-400"><span>{b.lowLabel}</span><span>{b.highLabel}</span></div>
						</div>
					{:else if b.type === 'rsvp'}
						<div class="rounded-md border border-zinc-200 p-4">
							<div class="font-semibold">{b.eventTitle}</div>
							<div class="text-[13px] text-zinc-600">{formatEvent(b.eventDate)} · {b.eventLocation}</div>
							<div class="mt-3 flex flex-wrap gap-2">
								{#each ['Yes', 'Maybe', 'No'] as r (r)}
									<a href="#rsvp" onclick={(e) => e.preventDefault()} class={cn(cta, 'border border-zinc-300 py-1.5 text-zinc-800', r === 'Yes' && 'border-indigo-600 bg-indigo-600 text-white')}>{r}</a>
								{/each}
							</div>
							<div class="mt-2 text-[11px] text-zinc-400">Includes an .ics calendar invite</div>
						</div>
					{/if}
				{/each}
			</div>
			<div class="mt-8 border-t pt-4 text-[11px] leading-relaxed text-zinc-400">
				{attribution(leader)} via Cadence. You’re receiving this because you’re in “{audienceName}”.
				{#if d.sender.replyRouting === 'no_reply' && d.sender.autoResponse}<br />Replies receive: “{d.sender.autoResponse}”{:else}<br />Replies go to {replyTo}.{/if}
			</div>
		</div>
	</div>
</div>
