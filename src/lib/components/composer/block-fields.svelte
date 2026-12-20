<script lang="ts">
	import Plus from 'lucide-svelte/icons/plus';
	import X from 'lucide-svelte/icons/x';
	import ShieldAlert from 'lucide-svelte/icons/shield-alert';
	import Activity from 'lucide-svelte/icons/activity';
	import { base } from '$app/paths';
	import type { MessageBlock } from '$lib/types';
	import { Input } from '$lib/components/ui/input';
	import { Switch } from '$lib/components/ui/switch';
	import { isKnownDomain } from '$lib/data/comms-logic';
	import { cn } from '$lib/utils';
	import RichTextField from './rich-text-field.svelte';
	import { hostOf, resolveImage, SAMPLE_IMAGES } from './blocks';

	let { block: b = $bindable() }: { block: MessageBlock } = $props();

	const tones = ['info', 'warning', 'success'] as const;
	const ackLabels = ['Got it', 'I’ve read it', 'Acknowledged', 'Done ✓'];
	const lbl = 'mb-1 block text-[11px] font-medium text-muted-foreground';
	const seg = (on: boolean) =>
		cn('h-6 rounded px-2 text-[11px] font-medium capitalize', on ? 'bg-background shadow-xs ring-1 ring-border' : 'text-muted-foreground hover:text-foreground');

	const urlState = $derived.by(() => {
		if (b.type !== 'button' && b.type !== 'link') return null;
		if (!b.url.trim()) return { tone: 'text-red-600', text: 'URL required' };
		const h = hostOf(b.url);
		if (!h) return { tone: 'text-red-600', text: 'Not a valid URL — include https://' };
		if (!isKnownDomain(h)) return { tone: 'text-amber-700', text: `New external domain ${h} → Tier 3 verified approval`, shield: true };
		return { tone: 'text-emerald-700', text: `Verified domain · ${h}` };
	});
</script>

<div class="space-y-2.5">
	{#if b.type === 'headline'}
		<div class="flex flex-col gap-2 sm:flex-row sm:items-center">
			<Input bind:value={b.text} class={cn('font-semibold', b.size === 'lg' ? 'text-[15px]' : 'text-[13px]')} aria-label="Headline text" />
			<div class="inline-flex w-fit shrink-0 rounded-md bg-muted p-0.5">
				<button type="button" class={seg(b.size === 'lg')} onclick={() => b.type === 'headline' && (b.size = 'lg')}>Large</button>
				<button type="button" class={seg(b.size === 'md')} onclick={() => b.type === 'headline' && (b.size = 'md')}>Medium</button>
			</div>
		</div>
	{:else if b.type === 'richtext'}
		<RichTextField bind:value={b.text} id={`text-${b.id}`} />
		<p class="text-[11px] text-muted-foreground">**bold** · *italic* · “- ” for bullets · merge fields resolve per recipient</p>
	{:else if b.type === 'image'}
		<div class="grid grid-cols-4 gap-1.5">
			{#each SAMPLE_IMAGES as img (img.url)}
				<button
					type="button"
					class={cn('overflow-hidden rounded-md border-2 transition-colors', b.url === img.url ? 'border-brand' : 'border-transparent hover:border-border')}
					onclick={() => {
						if (b.type !== 'image') return;
						b.url = img.url;
					}}
					aria-label={`Use sample image: ${img.label}`}
				>
					<img src={resolveImage(img.url, base)} alt="" class="aspect-[2/1] w-full object-cover" />
					<span class="block bg-surface py-0.5 text-[10px] text-muted-foreground">{img.label}</span>
				</button>
			{/each}
		</div>
		<div>
			<label class={lbl} for={`url-${b.id}`}>Image URL</label>
			<Input id={`url-${b.id}`} bind:value={b.url} placeholder="https://…" />
		</div>
		<div>
			<label class={cn(lbl, 'flex items-center justify-between')} for={`alt-${b.id}`}>
				<span>Alt text <span class="text-red-600">*</span></span>
				{#if !b.alt.trim()}<span class="text-red-600">Required for pre-send checks</span>{/if}
			</label>
			<Input id={`alt-${b.id}`} bind:value={b.alt} placeholder="Describe the image for screen readers" aria-invalid={!b.alt.trim()} />
			{#if !b.alt.trim()}
				{const sample = $derived(SAMPLE_IMAGES.find((s) => s.url === (b.type === 'image' ? b.url : '')))}
				{#if sample}
					<button type="button" class="mt-1 text-[11px] text-brand hover:underline" onclick={() => b.type === 'image' && (b.alt = sample.alt)}>Use suggested: “{sample.alt}”</button>
				{/if}
			{/if}
		</div>
		<div>
			<label class={lbl} for={`cap-${b.id}`}>Caption (optional)</label>
			<Input id={`cap-${b.id}`} bind:value={b.caption} />
		</div>
	{:else if b.type === 'callout'}
		<div class="inline-flex rounded-md bg-muted p-0.5">
			{#each tones as t (t)}
				<button type="button" class={seg(b.tone === t)} onclick={() => b.type === 'callout' && (b.tone = t)}>
					<span class={cn('mr-1 inline-block size-2 rounded-full', t === 'info' ? 'bg-sky-500' : t === 'warning' ? 'bg-amber-500' : 'bg-emerald-500')}></span>{t}
				</button>
			{/each}
		</div>
		<Input bind:value={b.title} placeholder="Title (optional)" aria-label="Callout title" />
		<RichTextField bind:value={b.text} id={`text-${b.id}`} rows={2} />
	{:else if b.type === 'quote'}
		<textarea bind:value={b.text} rows="2" class="block w-full rounded-md border bg-background px-2.5 py-1.5 text-[13px] italic shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30" aria-label="Quote text"></textarea>
		<Input bind:value={b.attribution} placeholder="— Attribution" aria-label="Attribution" />
	{:else if b.type === 'button' || b.type === 'link'}
		<div class="grid gap-2 sm:grid-cols-[1fr_1.4fr]">
			<div>
				<label class={lbl} for={`label-${b.id}`}>Label</label>
				<Input id={`label-${b.id}`} bind:value={b.label} />
			</div>
			<div>
				<label class={lbl} for={`url-${b.id}`}>URL</label>
				<Input id={`url-${b.id}`} bind:value={b.url} placeholder="https://" aria-invalid={urlState?.tone === 'text-red-600'} />
			</div>
		</div>
		<div class="flex flex-wrap items-center justify-between gap-2">
			{#if urlState}
				<span class={cn('inline-flex items-center gap-1 text-[11px]', urlState.tone)}>
					{#if urlState.shield}<ShieldAlert class="size-3" />{/if}{urlState.text}
				</span>
			{/if}
			<div class="flex items-center gap-3">
				{#if b.type === 'button'}
					<div class="inline-flex rounded-md bg-muted p-0.5">
						<button type="button" class={seg(b.style === 'primary')} onclick={() => b.type === 'button' && (b.style = 'primary')}>Primary</button>
						<button type="button" class={seg(b.style === 'default')} onclick={() => b.type === 'button' && (b.style = 'default')}>Default</button>
					</div>
				{/if}
				<label class="inline-flex items-center gap-1.5 text-[11px] font-medium">
					<Activity class="size-3 text-muted-foreground" /> Tracked link
					<Switch bind:checked={b.tracked} aria-label="Tracked link" />
				</label>
			</div>
		</div>
	{:else if b.type === 'divider'}
		<hr class="my-1" />
	{:else if b.type === 'acknowledge'}
		<div class="grid gap-2 sm:grid-cols-[1.6fr_1fr]">
			<div>
				<label class={lbl} for={`prompt-${b.id}`}>Prompt</label>
				<Input id={`prompt-${b.id}`} bind:value={b.prompt} />
			</div>
			<div>
				<label class={lbl} for={`label-${b.id}`}>Button label</label>
				<Input id={`label-${b.id}`} bind:value={b.label} />
			</div>
		</div>
		<div class="flex flex-wrap gap-1">
			{#each ackLabels as l (l)}
				<button type="button" class="rounded border px-1.5 py-px text-[11px] text-muted-foreground hover:bg-accent" onclick={() => b.type === 'acknowledge' && (b.label = l)}>{l}</button>
			{/each}
		</div>
	{:else if b.type === 'poll'}
		<Input bind:value={b.question} placeholder="Question" aria-label="Poll question" class="font-medium" />
		<div class="space-y-1.5">
			{#each b.options as _, i (i)}
				<div class="flex items-center gap-1.5">
					<span class="inline-flex size-4 shrink-0 rounded-full border"></span>
					<Input bind:value={b.options[i]} aria-label={`Option ${i + 1}`} class="h-7" />
					<button
						type="button"
						class="inline-flex size-7 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30"
						disabled={b.options.length <= 2}
						aria-label={`Remove option ${i + 1}`}
						onclick={() => b.type === 'poll' && b.options.splice(i, 1)}><X class="size-3.5" /></button
					>
				</div>
			{/each}
		</div>
		<div class="flex items-center justify-between">
			<button
				type="button"
				class="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground disabled:opacity-40"
				disabled={b.options.length >= 6}
				onclick={() => b.type === 'poll' && b.options.push(`Option ${String.fromCharCode(65 + b.options.length)}`)}><Plus class="size-3.5" /> Add option</button
			>
			<label class="inline-flex items-center gap-1.5 text-[11px] font-medium">Anonymous <Switch bind:checked={b.anonymous} aria-label="Anonymous poll" /></label>
		</div>
	{:else if b.type === 'rating'}
		<Input bind:value={b.question} placeholder="Prompt" aria-label="Rating prompt" class="font-medium" />
		<div class="flex items-center gap-1.5">
			{#each [1, 2, 3, 4, 5] as n (n)}
				<span class="inline-flex size-7 items-center justify-center rounded-md border text-xs font-medium text-muted-foreground tabular-nums">{n}</span>
			{/each}
		</div>
		<div class="grid grid-cols-2 gap-2">
			<div><label class={lbl} for={`low-${b.id}`}>1 = low label</label><Input id={`low-${b.id}`} bind:value={b.lowLabel} /></div>
			<div><label class={lbl} for={`high-${b.id}`}>5 = high label</label><Input id={`high-${b.id}`} bind:value={b.highLabel} /></div>
		</div>
	{:else if b.type === 'rsvp'}
		<Input bind:value={b.eventTitle} placeholder="Event title" aria-label="Event title" class="font-medium" />
		<div class="grid gap-2 sm:grid-cols-2">
			<div>
				<label class={lbl} for={`when-${b.id}`}>Date & time (ET)</label>
				<input id={`when-${b.id}`} type="datetime-local" bind:value={b.eventDate} class="h-8 w-full rounded-md border bg-background px-2 text-[13px] shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30" />
			</div>
			<div><label class={lbl} for={`where-${b.id}`}>Location</label><Input id={`where-${b.id}`} bind:value={b.eventLocation} /></div>
		</div>
		<div class="flex gap-1.5 text-[11px] text-muted-foreground">Responses: <span class="rounded bg-emerald-50 px-1.5 text-emerald-700">Yes</span><span class="rounded bg-amber-50 px-1.5 text-amber-700">Maybe</span><span class="rounded bg-zinc-100 px-1.5">No</span></div>
	{/if}
</div>
