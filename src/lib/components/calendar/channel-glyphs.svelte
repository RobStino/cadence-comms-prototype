<script lang="ts">
	import type { ChannelKey } from '$lib/types';
	import Hash from 'lucide-svelte/icons/hash';
	import UsersRound from 'lucide-svelte/icons/users-round';
	import Mail from 'lucide-svelte/icons/mail';
	import { CHANNEL_LABELS } from '$lib/data/meta';
	import { cn } from '$lib/utils';

	let { channels, class: className }: { channels: ChannelKey[]; class?: string } = $props();

	const META = {
		slack: { icon: Hash, tone: 'bg-[#4A154B]/10 text-[#4A154B]' },
		teams: { icon: UsersRound, tone: 'bg-[#5059C9]/12 text-[#4048b0]' },
		email: { icon: Mail, tone: 'bg-sky-500/10 text-sky-700' }
	} as const;
</script>

<span class={cn('inline-flex items-center gap-0.5', className)}>
	{#each channels as c (c)}
		{const Icon = $derived(META[c].icon)}
		<span class={cn('inline-flex size-4 items-center justify-center rounded', META[c].tone)} title={CHANNEL_LABELS[c]}>
			<Icon class="size-2.5" strokeWidth={2.5} />
			<span class="sr-only">{CHANNEL_LABELS[c]}</span>
		</span>
	{/each}
</span>
