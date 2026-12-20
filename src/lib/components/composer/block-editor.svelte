<script lang="ts">
	import GripVertical from 'lucide-svelte/icons/grip-vertical';
	import ArrowUp from 'lucide-svelte/icons/arrow-up';
	import ArrowDown from 'lucide-svelte/icons/arrow-down';
	import Copy from 'lucide-svelte/icons/copy';
	import Trash2 from 'lucide-svelte/icons/trash-2';
	import Plus from 'lucide-svelte/icons/plus';
	import Split from 'lucide-svelte/icons/split';
	import Users from 'lucide-svelte/icons/users';
	import type { BlockType, BlockVariant } from '$lib/types';
	import * as Popover from '$lib/components/ui/popover';
	import { BLOCK_LABELS } from '$lib/data/meta';
	import { cn } from '$lib/utils';
	import { composer } from './composer.svelte';
	import { BLOCK_DESCRIPTIONS, BLOCK_GROUPS, VARIANT_LABELS } from './blocks';
	import { BLOCK_ICONS } from './block-icons';
	import BlockFields from './block-fields.svelte';

	const d = $derived(composer.draft!);

	let addOpen = $state<number | null>(null);
	let armed = $state<string | null>(null);
	let dragFrom = $state<number | null>(null);
	let dropAt = $state<number | null>(null);

	function add(type: BlockType, at: number) {
		composer.addBlock(type, at);
		addOpen = null;
	}

	function ondrop(i: number) {
		if (dragFrom !== null) composer.moveBlock(dragFrom, dragFrom < i ? i - 1 : i);
		dragFrom = dropAt = null;
		armed = null;
	}

	const variantTone: Record<BlockVariant, string> = {
		all: 'bg-muted text-muted-foreground',
		managers: 'bg-violet-500/10 text-violet-700',
		non_managers: 'bg-teal-500/10 text-teal-700'
	};
	const variants: BlockVariant[] = ['all', 'non_managers', 'managers'];
</script>

{#snippet adder(at: number, compact: boolean)}
	<Popover.Root open={addOpen === at} onOpenChange={(o) => (addOpen = o ? at : null)}>
		<Popover.Trigger
			class={cn(
				'flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40',
				compact ? 'group/add h-5 w-full' : 'h-10 w-full border border-dashed hover:border-foreground/30 hover:bg-surface'
			)}
			aria-label="Add block"
		>
			{#if compact}
				<span class="h-px flex-1 bg-transparent group-hover/add:bg-border"></span>
				<span class="inline-flex size-5 items-center justify-center rounded-full border bg-background opacity-0 shadow-xs group-hover/add:opacity-100 group-focus-visible/add:opacity-100"><Plus class="size-3" /></span>
				<span class="h-px flex-1 bg-transparent group-hover/add:bg-border"></span>
			{:else}
				<Plus class="size-4" /> Add block
			{/if}
		</Popover.Trigger>
		<Popover.Content class="w-[min(460px,calc(100vw-1.5rem))] p-2" align="center">
			{#each BLOCK_GROUPS as g (g.label)}
				<div class="px-1 pt-1 pb-1 text-[11px] font-medium text-muted-foreground">{g.label}</div>
				<div class="grid grid-cols-2 gap-1 sm:grid-cols-3">
					{#each g.types as t (t)}
						{const Icon = $derived(BLOCK_ICONS[t])}
						<button type="button" class="flex items-start gap-2 rounded-md p-1.5 text-left hover:bg-accent" onclick={() => add(t, at)}>
							<span class="inline-flex size-6 shrink-0 items-center justify-center rounded-md border bg-background"><Icon class="size-3.5" /></span>
							<span class="min-w-0">
								<span class="block text-xs font-medium">{t === 'richtext' ? 'Rich text' : t === 'acknowledge' ? 'Acknowledge' : BLOCK_LABELS[t]}</span>
								<span class="block truncate text-[10.5px] text-muted-foreground">{BLOCK_DESCRIPTIONS[t]}</span>
							</span>
						</button>
					{/each}
				</div>
			{/each}
		</Popover.Content>
	</Popover.Root>
{/snippet}

<div class="space-y-0">
	{#each d.blocks as b, i (b.id)}
		{const Icon = $derived(BLOCK_ICONS[b.type])}
		{const v = $derived(b.variant ?? 'all')}
		<div class="px-1">{@render adder(i, true)}</div>
		<div
			id={`block-${b.id}`}
			role="listitem"
			draggable={armed === b.id}
			ondragstart={(e) => {
				dragFrom = i;
				e.dataTransfer?.setData('text/plain', b.id);
				if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
			}}
			ondragend={() => {
				dragFrom = dropAt = null;
				armed = null;
			}}
			ondragover={(e) => {
				if (dragFrom === null) return;
				e.preventDefault();
				const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
				dropAt = e.clientY < r.top + r.height / 2 ? i : i + 1;
			}}
			ondrop={(e) => {
				e.preventDefault();
				if (dropAt !== null) ondrop(dropAt);
			}}
			class={cn(
				'group relative scroll-mt-24 rounded-xl border bg-card transition-[box-shadow,opacity,border-color]',
				composer.highlightBlockId === b.id && 'border-brand/50 ring-[3px] ring-brand/20',
				dragFrom === i && 'opacity-40',
				dropAt === i && dragFrom !== null && 'before:absolute before:inset-x-2 before:-top-1.5 before:h-0.5 before:rounded before:bg-brand',
				dropAt === i + 1 && dragFrom !== null && 'after:absolute after:inset-x-2 after:-bottom-1.5 after:h-0.5 after:rounded after:bg-brand'
			)}
		>
			<div class="flex items-center gap-1.5 border-b px-2 py-1.5">
				<button
					type="button"
					class="hidden cursor-grab touch-none rounded p-0.5 text-muted-foreground hover:bg-accent active:cursor-grabbing sm:inline-flex"
					aria-label="Drag to reorder"
					onpointerdown={() => (armed = b.id)}
					onpointerup={() => (armed = null)}
				>
					<GripVertical class="size-3.5" />
				</button>
				<span class="inline-flex size-5 items-center justify-center rounded bg-muted"><Icon class="size-3" /></span>
				<span class="text-xs font-medium">{b.type === 'richtext' ? 'Rich text' : BLOCK_LABELS[b.type]}</span>
				<Popover.Root>
					<Popover.Trigger
						class={cn('ml-1 inline-flex items-center gap-1 rounded px-1.5 py-px text-[10.5px] font-medium', variantTone[v])}
						aria-label="Segment variant"
						title="Who sees this block (segment variant)"
					>
						<Users class="size-3" />{VARIANT_LABELS[v]}
					</Popover.Trigger>
					<Popover.Content class="w-60 p-1" align="start">
						<div class="px-2 pt-1 pb-1.5 text-[11px] text-muted-foreground">Segment variant — who sees this block</div>
						{#each variants as opt (opt)}
							<button
								type="button"
								class={cn('flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent', v === opt && 'bg-accent font-medium')}
								onclick={() => {
									b.variant = opt === 'all' ? undefined : opt;
									if (opt !== 'all') composer.variant = opt;
								}}
							>
								<span class={cn('size-2 rounded-full', opt === 'all' ? 'bg-zinc-400' : opt === 'managers' ? 'bg-violet-500' : 'bg-teal-500')}></span>
								{VARIANT_LABELS[opt]}
							</button>
						{/each}
						{#if v === 'all'}
							<button type="button" class="mt-1 flex w-full items-center gap-2 rounded-md border-t px-2 py-1.5 text-left text-xs text-brand hover:bg-accent" onclick={() => composer.addManagerVariant(i)}>
								<Split class="size-3.5" /> Add a tailored managers variant
							</button>
						{/if}
					</Popover.Content>
				</Popover.Root>
				<div class="ml-auto flex items-center gap-0.5 text-muted-foreground">
					<button type="button" class="inline-flex size-6 items-center justify-center rounded hover:bg-accent hover:text-foreground disabled:opacity-30" disabled={i === 0} onclick={() => composer.moveBlock(i, i - 1)} aria-label="Move up"><ArrowUp class="size-3.5" /></button>
					<button type="button" class="inline-flex size-6 items-center justify-center rounded hover:bg-accent hover:text-foreground disabled:opacity-30" disabled={i === d.blocks.length - 1} onclick={() => composer.moveBlock(i, i + 1)} aria-label="Move down"><ArrowDown class="size-3.5" /></button>
					<button type="button" class="inline-flex size-6 items-center justify-center rounded hover:bg-accent hover:text-foreground" onclick={() => composer.duplicateBlock(i)} aria-label="Duplicate block"><Copy class="size-3.5" /></button>
					<button type="button" class="inline-flex size-6 items-center justify-center rounded hover:bg-red-50 hover:text-red-600" onclick={() => composer.removeBlock(i)} aria-label="Delete block"><Trash2 class="size-3.5" /></button>
				</div>
			</div>
			<div class="p-3">
				<BlockFields bind:block={d.blocks[i]!} />
			</div>
		</div>
	{/each}
	<div class="pt-3">{@render adder(d.blocks.length, false)}</div>
</div>
