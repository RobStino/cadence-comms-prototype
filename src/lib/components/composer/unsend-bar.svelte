<script lang="ts">
	import { fly } from 'svelte/transition';
	import Send from 'lucide-svelte/icons/send';
	import CalendarClock from 'lucide-svelte/icons/calendar-clock';
	import Undo2 from 'lucide-svelte/icons/undo-2';
	import { formatDateTime } from '$lib/data/dates';
	import { sendHold } from './send-hold.svelte';
</script>

{#if sendHold.hold}
	{const h = $derived(sendHold.hold)}
	<div
		class="fixed inset-x-3 bottom-[4.25rem] z-[55] mx-auto max-w-lg overflow-hidden rounded-xl border bg-primary text-primary-foreground shadow-2xl md:bottom-6"
		role="status"
		aria-live="polite"
		transition:fly={{ y: 16, duration: 180 }}
	>
		<div class="flex items-center gap-3 px-3.5 py-2.5">
			<span class="relative inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-[15px] font-semibold tabular-nums">
				{sendHold.remaining}
			</span>
			<div class="min-w-0 flex-1">
				<div class="flex items-center gap-1.5 text-[13px] font-medium">
					{#if h.target === 'sent'}<Send class="size-3.5" /> Sending{:else}<CalendarClock class="size-3.5" /> Scheduling{/if}
					<span class="truncate">“{h.title}”</span>
				</div>
				<div class="truncate text-[11px] opacity-70">
					{h.target === 'sent' ? `To ${h.recipients} people` : `For ${formatDateTime(h.scheduledAt!)} · ${h.recipients} people`} · commits in {sendHold.remaining}s
				</div>
			</div>
			<button
				type="button"
				class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-white px-3 text-[13px] font-semibold text-zinc-900 hover:bg-white/90"
				onclick={() => sendHold.unsend()}
			>
				<Undo2 class="size-3.5" /> Unsend
			</button>
		</div>
		<div class="h-1 bg-white/10"><div class="h-full bg-emerald-400 transition-[width] duration-100 ease-linear" style:width={`${sendHold.progress * 100}%`}></div></div>
	</div>
{/if}
