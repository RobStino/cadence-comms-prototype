<script lang="ts">
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import Plus from 'lucide-svelte/icons/plus';
	import PanelLeftClose from 'lucide-svelte/icons/panel-left-close';
	import PanelLeftOpen from 'lucide-svelte/icons/panel-left-open';
	import { Button } from '$lib/components/ui/button';
	import { SimpleTooltip } from '$lib/components/ui/tooltip';
	import { Avatar } from '$lib/components/ui/avatar';
	import LogoMark from './logo-mark.svelte';
	import { NAV_ITEMS } from './nav';
	import { comms } from '$lib/stores/comms.svelte';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { employees, getEmployee } from '$lib/data/employees';
	import { CURRENT_USER_ID, COMPANY_NAME } from '$lib/data/clock';
	import { ui } from '$lib/stores/ui.svelte';
	import { cn } from '$lib/utils';

	let { collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void } = $props();

	const me = getEmployee(CURRENT_USER_ID)!;

	const isActive = (href: string) => {
		const path = page.url.pathname.replace(base, '') || '/';
		return href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);
	};

	const badgeFor = (href: string): { value: number; tone: 'danger' | 'muted' } | null => {
		if (href === '/') {
			const n = comms.atRisk.length;
			return n ? { value: n, tone: 'danger' } : null;
		}
		if (href === '/audiences') return { value: audienceStore.approved.length, tone: 'muted' };
		if (href === '/composer') {
			const n = comms.statusCounts.draft + comms.statusCounts.in_review;
			return n ? { value: n, tone: 'muted' } : null;
		}
		return null;
	};

	function newMessage() {
		onNavigate?.();
		goto(`${base}/composer?new=1`);
	}
</script>

<div class="flex h-full flex-col">
	<!-- Brand -->
	<div class={cn('flex h-14 shrink-0 items-center gap-2.5 px-3', collapsed && 'justify-center px-0')}>
		<LogoMark />
		{#if !collapsed}
			<div class="min-w-0 flex-1 leading-tight">
				<div class="text-[14px] font-semibold tracking-tight">Cadence</div>
				<div class="truncate text-[11px] text-muted-foreground">
					{COMPANY_NAME} · {employees.length} people
				</div>
			</div>
		{/if}
	</div>

	<!-- Primary action -->
	<div class={cn('px-3 pb-2', collapsed && 'px-2')}>
		{#if collapsed}
			<SimpleTooltip text="New message" side="right">
				{#snippet children(props)}
					<Button {...props} size="icon" class="w-full" onclick={newMessage} aria-label="New message">
						<Plus />
					</Button>
				{/snippet}
			</SimpleTooltip>
		{:else}
			<Button class="w-full justify-start" onclick={newMessage}>
				<Plus />
				New message
				<span class="ml-auto rounded border border-white/20 px-1 font-mono text-[10px] opacity-70">N</span>
			</Button>
		{/if}
	</div>

	<!-- Nav -->
	<nav class={cn('flex flex-col gap-0.5 px-2 py-1')} aria-label="Primary">
		{#if !collapsed}
			<div class="px-2 pt-2 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground/80 uppercase">
				Workspace
			</div>
		{/if}
		{#each NAV_ITEMS as item (item.href)}
			{const active = $derived(isActive(item.href))}
			{const badge = $derived(badgeFor(item.href))}
			<SimpleTooltip text={item.label} side="right" disabled={!collapsed}>
				{#snippet children(props)}
					<a
						{...props}
						href={`${base}${item.href}`}
						onclick={() => onNavigate?.()}
						aria-current={active ? 'page' : undefined}
						class={cn(
							'group relative flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground',
							active && 'bg-sidebar-accent text-foreground',
							collapsed && 'justify-center px-0'
						)}
					>
						<item.icon class={cn('size-4 shrink-0', active ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground')} />
						{#if !collapsed}
							<span class="flex-1 truncate">{item.label}</span>
							{#if badge}
								<span
									class={cn(
										'min-w-5 rounded px-1 text-center text-[11px] tabular-nums',
										badge.tone === 'danger' ? 'bg-red-500/10 font-semibold text-red-700' : 'text-muted-foreground'
									)}>{badge.value}</span
								>
							{/if}
						{:else if badge?.tone === 'danger'}
							<span class="absolute top-1.5 right-2.5 size-1.5 rounded-full bg-red-500"></span>
						{/if}
					</a>
				{/snippet}
			</SimpleTooltip>
		{/each}
	</nav>

	<div class="flex-1"></div>

	<!-- Footer -->
	<div class="flex flex-col gap-1 border-t border-sidebar-border p-2">
		<SimpleTooltip text="Workday HRIS · Synced 4m ago · zero-copy (directory is read live, never stored)" side="right">
			{#snippet children(props)}
				<div
					{...props}
					class={cn(
						'flex h-8 items-center gap-2 rounded-md px-2 text-[12px] text-muted-foreground',
						collapsed && 'justify-center px-0'
					)}
				>
					<span class="relative flex size-2 shrink-0">
						<span class="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-50"></span>
						<span class="relative inline-flex size-2 rounded-full bg-emerald-500"></span>
					</span>
					{#if !collapsed}
						<span class="truncate"><span class="font-medium text-foreground/80">Workday HRIS</span> · Synced 4m ago</span>
					{/if}
				</div>
			{/snippet}
		</SimpleTooltip>

		<div class={cn('flex items-center gap-2.5 rounded-md px-2 py-1.5', collapsed && 'justify-center px-0')}>
			<Avatar name={me.name} size="sm" />
			{#if !collapsed}
				<div class="min-w-0 flex-1 leading-tight">
					<div class="truncate text-[13px] font-medium">{me.name}</div>
					<div class="truncate text-[11px] text-muted-foreground">{me.title}</div>
				</div>
			{/if}
		</div>

		<div class="hidden md:block">
			<SimpleTooltip text={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} side="right">
				{#snippet children(props)}
					<button
						{...props}
						type="button"
						onclick={() => ui.toggleSidebar()}
						class={cn(
							'flex h-7 w-full items-center gap-2 rounded-md px-2 text-[12px] text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground',
							collapsed && 'justify-center px-0'
						)}
						aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
					>
						{#if collapsed}
							<PanelLeftOpen class="size-4" />
						{:else}
							<PanelLeftClose class="size-4" />
							<span>Collapse</span>
							<span class="ml-auto font-mono text-[10px] opacity-70">[</span>
						{/if}
					</button>
				{/snippet}
			</SimpleTooltip>
		</div>
	</div>
</div>
