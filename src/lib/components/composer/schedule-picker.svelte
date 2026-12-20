<script lang="ts">
	import Zap from 'lucide-svelte/icons/zap';
	import CalendarClock from 'lucide-svelte/icons/calendar-clock';
	import TriangleAlert from 'lucide-svelte/icons/triangle-alert';
	import OctagonAlert from 'lucide-svelte/icons/octagon-alert';
	import Info from 'lucide-svelte/icons/info';
	import CircleCheck from 'lucide-svelte/icons/circle-check';
	import { Switch } from '$lib/components/ui/switch';
	import { NOW, TODAY } from '$lib/data/clock';
	import { addDays, dayOf, formatDateTime, timeOf, weekday } from '$lib/data/dates';
	import { cn } from '$lib/utils';
	import { composer } from './composer.svelte';

	const d = $derived(composer.draft!);
	const mode = $derived(d.scheduledAt ? 'schedule' : 'now');

	function setMode(m: 'now' | 'schedule') {
		if (m === 'now') d.scheduledAt = null;
		else if (!d.scheduledAt) d.scheduledAt = `${addDays(TODAY, 1)}T09:00`;
	}

	const nextMonday = addDays(TODAY, ((8 - weekday(TODAY)) % 7) || 7);
	const quick = [
		{ label: 'Tomorrow 9am', at: `${addDays(TODAY, 1)}T09:00` },
		{ label: 'Tue 10am', at: `${addDays(nextMonday, 1)}T10:00` },
		{ label: 'Christmas Day', at: '2026-12-25T10:00' },
		{ label: 'Jan 6 · 9am', at: '2027-01-06T09:00' }
	];

	const modes = [
		{ k: 'now', label: 'Send now', icon: Zap },
		{ k: 'schedule', label: 'Schedule', icon: CalendarClock }
	] as const;

	const sevIcon = { critical: OctagonAlert, warning: TriangleAlert, info: Info };
	const sevTone = { critical: 'border-red-200 bg-red-50 text-red-800', warning: 'border-amber-200 bg-amber-50 text-amber-900', info: 'border-sky-200 bg-sky-50 text-sky-900' };
</script>

<div class="space-y-3">
	<div class="inline-flex rounded-lg bg-muted p-0.5" role="radiogroup" aria-label="Send timing">
		{#each modes as o (o.k)}
			<button
				type="button"
				role="radio"
				aria-checked={mode === o.k}
				class={cn('inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-xs font-medium', mode === o.k ? 'bg-background shadow-xs ring-1 ring-border' : 'text-muted-foreground hover:text-foreground')}
				onclick={() => setMode(o.k)}
			>
				<o.icon class="size-3.5" />{o.label}
			</button>
		{/each}
	</div>

	{#if d.scheduledAt}
		<div class="flex flex-wrap items-center gap-2">
			<input
				type="date"
				aria-label="Send date"
				class="h-8 rounded-md border bg-background px-2 text-[13px] shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
				value={dayOf(d.scheduledAt)}
				min={TODAY}
				onchange={(e) => e.currentTarget.value && (d.scheduledAt = `${e.currentTarget.value}T${timeOf(d.scheduledAt!)}`)}
			/>
			<input
				type="time"
				aria-label="Send time"
				step="900"
				class="h-8 rounded-md border bg-background px-2 text-[13px] shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
				value={timeOf(d.scheduledAt)}
				onchange={(e) => e.currentTarget.value && (d.scheduledAt = `${dayOf(d.scheduledAt!)}T${e.currentTarget.value}`)}
			/>
			<span class="text-[11px] text-muted-foreground">ET (HQ)</span>
		</div>
		<div class="flex flex-wrap gap-1">
			{#each quick as q (q.label)}
				<button
					type="button"
					class={cn('rounded-md border px-2 py-0.5 text-[11px] font-medium hover:bg-accent', d.scheduledAt === q.at ? 'border-foreground/30 bg-accent' : 'text-muted-foreground')}
					onclick={() => (d.scheduledAt = q.at)}>{q.label}</button
				>
			{/each}
		</div>
		<label class="flex items-center gap-2 text-xs">
			<Switch bind:checked={d.recipientLocalTime} aria-label="Deliver in each recipient's local time" />
			Deliver at this time in each recipient’s local timezone
		</label>
	{:else}
		<p class="text-xs text-muted-foreground">Goes out right after confirmation and a 10-second unsend window · {formatDateTime(NOW)} ET</p>
	{/if}

	<div class="space-y-1.5" aria-live="polite">
		{#each composer.scheduleWarnings as w (w.kind + w.text)}
			{const Icon = $derived(sevIcon[w.severity])}
			<div class={cn('flex items-start gap-2 rounded-md border px-2.5 py-1.5 text-xs', sevTone[w.severity])}>
				<Icon class="mt-px size-3.5 shrink-0" />
				<div class="min-w-0"><div class="font-medium">{w.text}</div>{#if w.detail}<div class="opacity-80">{w.detail}</div>{/if}</div>
			</div>
		{/each}
		{#each composer.collisions as c (c.id)}
			<div class="flex items-start gap-2 rounded-md border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-xs text-orange-900">
				<TriangleAlert class="mt-px size-3.5 shrink-0" />
				<div class="min-w-0"><div class="font-medium">{c.kind === 'topic_collision' ? 'Topic collision' : 'Fatigue'}</div><div class="opacity-80">{c.text}</div></div>
			</div>
		{/each}
		{#if !composer.scheduleWarnings.length && !composer.collisions.length}
			<div class="flex items-center gap-2 text-xs text-emerald-700"><CircleCheck class="size-3.5" /> No holiday, weekend, working-hours or collision issues</div>
		{/if}
	</div>
</div>
