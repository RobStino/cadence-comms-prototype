<script lang="ts">
	import SquareDashed from 'lucide-svelte/icons/square-dashed';
	import AlertTriangle from 'lucide-svelte/icons/triangle-alert';
	import type { ChannelKey } from '$lib/types';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Textarea } from '$lib/components/ui/textarea';
	import { comms } from '$lib/stores/comms.svelte';
	import { audienceStore } from '$lib/stores/audiences.svelte';
	import { ui } from '$lib/stores/ui.svelte';
	import { employees, getEmployee, LEADERS } from '$lib/data/employees';
	import { addDays, formatDateTime } from '$lib/data/dates';
	import { checkSchedule } from '$lib/data/comms-logic';
	import { CHANNEL_LABELS } from '$lib/data/meta';
	import { CURRENT_USER_ID, NOW } from '$lib/data/clock';
	import { planner } from './planner.svelte';
	import { selectClass } from './ui';
	import { cn } from '$lib/utils';

	const owners = [...new Set([CURRENT_USER_ID, ...Object.values(LEADERS)])]
		.map((id) => getEmployee(id))
		.filter((e) => !!e);

	let title = $state('');
	let date = $state('');
	let time = $state('10:00');
	let audienceId = $state('');
	let ownerId = $state(CURRENT_USER_ID);
	let neededBy = $state('');
	let channels = $state<ChannelKey[]>(['slack', 'email']);
	let notes = $state('');

	// Reset the form each time the dialog opens.
	$effect(() => {
		if (!planner.placeholderDialog.open) return;
		const d = planner.placeholderDialog;
		title = '';
		date = d.date;
		time = d.time;
		audienceId = '';
		ownerId = CURRENT_USER_ID;
		neededBy = addDays(d.date, -3) < NOW.slice(0, 10) ? NOW.slice(0, 10) : addDays(d.date, -3);
		channels = ['slack', 'email'];
		notes = '';
	});

	const slot = $derived(`${date}T${time}`);
	const errors = $derived.by(() => {
		const e: string[] = [];
		if (!title.trim()) e.push('Give the hold a working title.');
		if (!date || slot < NOW) e.push('Pick a future slot.');
		if (neededBy && date && neededBy > date) e.push('Needed-by must be on or before the slot.');
		if (!channels.length) e.push('Pick at least one channel.');
		return e;
	});
	const warnings = $derived(
		date && time
			? checkSchedule(slot, audienceId ? audienceStore.recipients(audienceId) : employees, comms.moments).filter((w) => w.kind !== 'past')
			: []
	);

	function toggle(c: ChannelKey) {
		channels = channels.includes(c) ? channels.filter((x) => x !== c) : [...channels, c];
	}

	function submit(e: SubmitEvent) {
		e.preventDefault();
		if (errors.length) return;
		const p = comms.addPlaceholder({
			title: title.trim(),
			slotAt: slot,
			ownerId,
			neededBy: neededBy || date,
			audienceId: audienceId || null,
			channels: [...channels],
			notes: notes.trim(),
			tags: []
		});
		planner.placeholderDialog.open = false;
		ui.toast({
			title: 'Slot reserved',
			description: `${p.title} · ${formatDateTime(p.slotAt)}`,
			tone: 'success',
			action: { label: 'View', onClick: () => (planner.selection = { kind: 'placeholder', id: p.id }) }
		});
	}
</script>

<Dialog.Root bind:open={planner.placeholderDialog.open}>
	<Dialog.Content class="max-w-md">
		<Dialog.Header>
			<Dialog.Title class="flex items-center gap-2"><SquareDashed class="size-4" /> Reserve a slot</Dialog.Title>
			<Dialog.Description>Hold a send slot for something not yet written — e.g. “CEO update, content TBD”.</Dialog.Description>
		</Dialog.Header>
		<form class="grid gap-3" onsubmit={submit}>
			<div class="grid gap-1.5">
				<Label for="ph-title">Working title</Label>
				<Input id="ph-title" bind:value={title} placeholder="CEO update — content TBD" />
			</div>
			<div class="grid grid-cols-2 gap-3">
				<div class="grid gap-1.5">
					<Label for="ph-date">Target date</Label>
					<Input id="ph-date" type="date" bind:value={date} />
				</div>
				<div class="grid gap-1.5">
					<Label for="ph-time">Time (ET)</Label>
					<Input id="ph-time" type="time" step="900" bind:value={time} />
				</div>
			</div>
			<div class="grid gap-1.5">
				<Label for="ph-aud">Audience</Label>
				<select id="ph-aud" class={selectClass} bind:value={audienceId}>
					<option value="">TBD — decide later</option>
					{#each audienceStore.audiences as a (a.id)}
						<option value={a.id}>{a.name} ({audienceStore.size(a.id)})</option>
					{/each}
				</select>
			</div>
			<div class="grid grid-cols-2 gap-3">
				<div class="grid gap-1.5">
					<Label for="ph-owner">Owner</Label>
					<select id="ph-owner" class={selectClass} bind:value={ownerId}>
						{#each owners as o (o.id)}
							<option value={o.id}>{o.name}</option>
						{/each}
					</select>
				</div>
				<div class="grid gap-1.5">
					<Label for="ph-need">Content needed by</Label>
					<Input id="ph-need" type="date" bind:value={neededBy} max={date} />
				</div>
			</div>
			<fieldset class="grid gap-1.5">
				<legend class="mb-1.5 text-xs font-medium">Channels</legend>
				<div class="flex gap-1.5">
					{#each ['slack', 'teams', 'email'] as const as c (c)}
						<button
							type="button"
							aria-pressed={channels.includes(c)}
							class={cn(
								'h-7 rounded-md border px-2.5 text-xs font-medium',
								channels.includes(c) ? 'border-foreground/25 bg-accent text-foreground' : 'text-muted-foreground hover:bg-accent/60'
							)}
							onclick={() => toggle(c)}>{CHANNEL_LABELS[c]}</button
						>
					{/each}
				</div>
			</fieldset>
			<div class="grid gap-1.5">
				<Label for="ph-notes">Notes</Label>
				<Textarea id="ph-notes" bind:value={notes} placeholder="Context for whoever writes it…" class="min-h-14" />
			</div>

			{#if warnings.length}
				<div class="space-y-1 rounded-md border border-amber-200 bg-amber-50/60 px-2.5 py-2">
					{#each warnings as w (w.text)}
						<p class="flex items-start gap-1.5 text-[11px] text-amber-900"><AlertTriangle class="mt-px size-3 shrink-0" />{w.text}</p>
					{/each}
				</div>
			{/if}
			{#if errors.length && title}
				<p class="text-[11px] text-red-700">{errors[0]}</p>
			{/if}

			<Dialog.Footer>
				<Button variant="outline" onclick={() => (planner.placeholderDialog.open = false)}>Cancel</Button>
				<Button type="submit" disabled={errors.length > 0}>Reserve slot</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
