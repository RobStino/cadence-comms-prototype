<script lang="ts">
	import Bold from 'lucide-svelte/icons/bold';
	import Italic from 'lucide-svelte/icons/italic';
	import List from 'lucide-svelte/icons/list';
	import Braces from 'lucide-svelte/icons/braces';
	import { tick } from 'svelte';
	import { MERGE_FIELDS } from './blocks';

	let { value = $bindable(''), id, rows = 4 }: { value: string; id: string; rows?: number } = $props();
	let el = $state<HTMLTextAreaElement | null>(null);

	async function replaceSel(fn: (sel: string) => { text: string; cursor?: [number, number] }) {
		if (!el) return;
		const { selectionStart: a, selectionEnd: b } = el;
		const sel = value.slice(a, b);
		const r = fn(sel);
		value = value.slice(0, a) + r.text + value.slice(b);
		await tick();
		el.focus();
		const [s, e] = r.cursor ?? [a + r.text.length, a + r.text.length];
		el.setSelectionRange(a + s, a + e);
	}

	const wrap = (mark: string, placeholder: string) =>
		replaceSel((sel) => {
			const inner = sel || placeholder;
			return { text: `${mark}${inner}${mark}`, cursor: [mark.length, mark.length + inner.length] };
		});

	const bullets = () =>
		replaceSel((sel) => {
			const lines = (sel || 'List item').split('\n').map((l) => (l.startsWith('- ') ? l : `- ${l}`));
			const text = (el && el.selectionStart > 0 && value[el.selectionStart - 1] !== '\n' ? '\n' : '') + lines.join('\n');
			return { text };
		});

	const merge = (key: string) => replaceSel(() => ({ text: `{{${key}}}` }));
</script>

<div class="overflow-hidden rounded-md border bg-background shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/30">
	<div class="flex flex-wrap items-center gap-0.5 border-b bg-surface px-1 py-0.5">
		<button type="button" class="inline-flex size-6 items-center justify-center rounded hover:bg-accent" title="Bold (**text**)" aria-label="Bold" onclick={() => wrap('**', 'bold text')}><Bold class="size-3.5" /></button>
		<button type="button" class="inline-flex size-6 items-center justify-center rounded hover:bg-accent" title="Italic (*text*)" aria-label="Italic" onclick={() => wrap('*', 'italic text')}><Italic class="size-3.5" /></button>
		<button type="button" class="inline-flex size-6 items-center justify-center rounded hover:bg-accent" title="Bulleted list" aria-label="Bulleted list" onclick={bullets}><List class="size-3.5" /></button>
		<span class="mx-1 h-4 w-px bg-border"></span>
		<Braces class="size-3 text-muted-foreground" />
		{#each MERGE_FIELDS as f (f.key)}
			<button
				type="button"
				class="rounded px-1.5 py-0.5 font-mono text-[10.5px] text-brand hover:bg-brand/10"
				title={`Insert ${f.label} merge field`}
				onclick={() => merge(f.key)}>{`{{${f.key}}}`}</button
			>
		{/each}
	</div>
	<textarea
		bind:this={el}
		bind:value
		{id}
		{rows}
		class="block w-full resize-y bg-transparent px-2.5 py-2 text-[13px] leading-relaxed outline-none"
		aria-label="Rich text"
	></textarea>
</div>
