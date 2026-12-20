<script lang="ts">
	import Search from 'lucide-svelte/icons/search';
	import Lock from 'lucide-svelte/icons/lock';
	import type { Audience, AudienceResult } from '$lib/types';
	import { employeeById, getEmployee } from '$lib/data/employees';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { Avatar } from '$lib/components/ui/avatar';
	import { Input } from '$lib/components/ui/input';
	import NewAudienceMenu from './new-audience-menu.svelte';
	import { KIND_META } from './shared';
	import { workspace } from './workspace.svelte';
	import { cn } from '$lib/utils';

	let q = $state('');

	const list = $derived.by(() => {
		const s = q.trim().toLowerCase();
		return audienceStore.audiences.filter(
			(a) => !s || `${a.name} ${a.description} ${a.kind} ${getEmployee(a.ownerId)?.name ?? ''}`.toLowerCase().includes(s)
		);
	});
	const sections = $derived([
		{ title: 'Approved library', items: list.filter((a) => a.approved) },
		{ title: 'Custom & drafts', items: list.filter((a) => !a.approved) }
	]);

	function resultFor(a: Audience): AudienceResult | undefined {
		return a.id === workspace.selectedId && workspace.result ? workspace.result : audienceStore.result(a.id);
	}

	function reach(r: AudienceResult | undefined) {
		const n = r?.recipientIds.length ?? 0;
		if (!r || !n) return { chat: 0, emailOnly: 0, none: 0, n };
		let emailOnly = 0;
		for (const id of r.recipientIds) {
			const c = employeeById.get(id)?.channels;
			if (c && !c.slack.reachable && !c.teams.reachable && c.email.reachable) emailOnly++;
		}
		const chat = r.channels.anyChat;
		return { chat, emailOnly, none: n - chat - emailOnly, n };
	}

	function onKeydown(e: KeyboardEvent) {
		if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
		e.preventDefault();
		const ids = sections.flatMap((s) => s.items.map((a) => a.id));
		const i = ids.indexOf(workspace.selectedId ?? '');
		const next = ids[Math.max(0, Math.min(ids.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
		if (next && workspace.select(next)) {
			document.getElementById(`aud-${next}`)?.focus();
		}
	}
</script>

<div class="flex h-full min-h-0 flex-col">
	<div class="flex items-center gap-2 border-b p-3">
		<div class="relative flex-1">
			<Search class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
			<Input bind:value={q} placeholder="Search audiences…" class="pl-7" aria-label="Search audiences" />
		</div>
		<NewAudienceMenu />
	</div>
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<div class="min-h-0 flex-1 overflow-y-auto p-2 scrollbar-thin" role="listbox" tabindex="-1" aria-label="Audience library" onkeydown={onKeydown}>
		{#each sections as s (s.title)}
			{#if s.items.length}
				<div class="px-2 pt-2 pb-1 text-[11px] font-medium text-muted-foreground">{s.title} · {s.items.length}</div>
				{#each s.items as a (a.id)}
					{const r = $derived(resultFor(a))}
					{const rc = $derived(reach(r))}
					{const meta = $derived(KIND_META[a.kind])}
					{const owner = $derived(getEmployee(a.ownerId))}
					{const active = $derived(a.id === workspace.selectedId)}
					<button
						id={`aud-${a.id}`}
						type="button"
						role="option"
						aria-selected={active}
						class={cn(
							'mb-0.5 block w-full rounded-lg border px-2.5 py-2 text-left transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none',
							active ? 'border-border bg-background shadow-xs' : 'border-transparent hover:bg-accent/60'
						)}
						onclick={() => workspace.select(a.id)}
					>
						<div class="flex items-center gap-1.5">
							<span class="min-w-0 flex-1 truncate text-[13px] font-medium">
								{a.name}{#if active && workspace.dirty}<span class="ml-1 text-amber-600" title="Unsaved changes">•</span>{/if}
							</span>
							{#if a.sensitive}<Lock class="size-3 shrink-0 text-amber-600" aria-label="Sensitive" />{/if}
							<span class="shrink-0 text-[13px] font-semibold tabular-nums">{r?.recipientIds.length ?? 0}</span>
						</div>
						<div class="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">{a.description || 'No description'}</div>
						<div class="mt-1.5 flex items-center gap-2">
							<span class={cn('inline-flex items-center gap-1 rounded border px-1 py-px text-[10px] font-medium', meta.tone)}>
								<meta.icon class="size-2.5" />
								{meta.short}
							</span>
							{#if owner}
								<span class="flex min-w-0 items-center gap-1 text-[11px] text-muted-foreground">
									<Avatar name={owner.name} size="xs" class="size-4 text-[8px]" />
									<span class="truncate">{owner.name}</span>
								</span>
							{/if}
							<span
								class="ml-auto flex h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-muted"
								title={`${rc.chat} on Slack/Teams · ${rc.emailOnly} email only · ${rc.none} unreachable`}
							>
								{#if rc.n}
									<span class="h-full bg-brand" style:width={`${(rc.chat / rc.n) * 100}%`}></span>
									<span class="h-full bg-sky-400" style:width={`${(rc.emailOnly / rc.n) * 100}%`}></span>
									<span class="h-full bg-red-400" style:width={`${(rc.none / rc.n) * 100}%`}></span>
								{/if}
							</span>
						</div>
					</button>
				{/each}
			{/if}
		{/each}
		{#if !list.length}
			<div class="px-3 py-10 text-center text-xs text-muted-foreground">No audiences match “{q}”.</div>
		{/if}
	</div>
</div>
