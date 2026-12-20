<script lang="ts">
	import '../app.css';
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import Menu from 'lucide-svelte/icons/menu';
	import Plus from 'lucide-svelte/icons/plus';
	import { Tooltip as TooltipPrimitive } from 'bits-ui';
	import * as Sheet from '$lib/components/ui/sheet';
	import { Button } from '$lib/components/ui/button';
	import SidebarContent from '$lib/components/shell/sidebar-content.svelte';
	import LogoMark from '$lib/components/shell/logo-mark.svelte';
	import Toaster from '$lib/components/shell/toaster.svelte';
	import UnsendBar from '$lib/components/composer/unsend-bar.svelte';
	import { NAV_ITEMS } from '$lib/components/shell/nav';
	import { ui } from '$lib/stores/ui.svelte';
	import { cn } from '$lib/utils';

	let { children } = $props();

	const current = $derived.by(() => {
		const path = page.url.pathname.replace(base, '') || '/';
		return NAV_ITEMS.find((n) => (n.href === '/' ? path === '/' : path.startsWith(n.href))) ?? NAV_ITEMS[0];
	});

	function onKeydown(e: KeyboardEvent) {
		const t = e.target as HTMLElement | null;
		if (t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		if (e.key === '[') ui.toggleSidebar();
		else if (e.key === 'n' || e.key === 'N') goto(`${base}/composer?new=1`);
	}
</script>

<svelte:head>
	<title>{current.label} · Cadence</title>
</svelte:head>

<svelte:window onkeydown={onKeydown} />

<TooltipPrimitive.Provider delayDuration={250}>
	<div class="flex h-dvh w-full overflow-hidden bg-background">
		<!-- Desktop sidebar -->
		<aside
			class={cn(
				'hidden shrink-0 border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out md:block',
				ui.sidebarCollapsed ? 'w-[60px]' : 'w-[240px]'
			)}
		>
			<SidebarContent collapsed={ui.sidebarCollapsed} />
		</aside>

		<!-- Mobile drawer -->
		<Sheet.Root bind:open={ui.mobileNavOpen}>
			<Sheet.Content side="left" class="w-[280px] bg-sidebar p-0" showCloseButton={false}>
				<Sheet.Title class="sr-only">Navigation</Sheet.Title>
				<SidebarContent onNavigate={() => (ui.mobileNavOpen = false)} />
			</Sheet.Content>
		</Sheet.Root>

		<div class="flex min-w-0 flex-1 flex-col">
			<!-- Mobile top bar -->
			<header
				class="flex h-12 shrink-0 items-center gap-2 border-b bg-background/95 px-2 backdrop-blur md:hidden"
			>
				<Button variant="ghost" size="icon" onclick={() => (ui.mobileNavOpen = true)} aria-label="Open navigation">
					<Menu />
				</Button>
				<a href={`${base}/`} class="flex items-center gap-2">
					<LogoMark class="size-6" />
					<span class="text-[14px] font-semibold tracking-tight">Cadence</span>
				</a>
				<span class="text-muted-foreground/60">/</span>
				<span class="truncate text-[13px] font-medium">{current.label}</span>
				<Button size="icon-sm" class="ml-auto" href={`${base}/composer?new=1`} aria-label="New message">
					<Plus />
				</Button>
			</header>

			<main class="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
				{@render children()}
			</main>

			<!-- Mobile bottom tab bar -->
			<nav class="flex h-14 shrink-0 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Primary mobile">
				{#each NAV_ITEMS as item (item.href)}
					{const active = $derived(current.href === item.href)}
					<a
						href={`${base}${item.href}`}
						class={cn(
							'flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium',
							active ? 'text-foreground' : 'text-muted-foreground'
						)}
						aria-current={active ? 'page' : undefined}
					>
						<item.icon class="size-[18px]" />
						{item.label}
					</a>
				{/each}
			</nav>
		</div>
	</div>
	<UnsendBar />
	<Toaster />
</TooltipPrimitive.Provider>
