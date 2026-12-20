<script lang="ts">
	import { cn, initials } from '$lib/utils';

	let {
		name,
		size = 'md',
		class: className
	}: { name: string; size?: 'xs' | 'sm' | 'md' | 'lg'; class?: string } = $props();

	const palette = [
		'bg-sky-100 text-sky-800',
		'bg-violet-100 text-violet-800',
		'bg-emerald-100 text-emerald-800',
		'bg-amber-100 text-amber-800',
		'bg-rose-100 text-rose-800',
		'bg-indigo-100 text-indigo-800',
		'bg-teal-100 text-teal-800',
		'bg-zinc-200 text-zinc-700'
	];
	const tone = $derived.by(() => {
		let h = 0;
		for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
		return palette[h % palette.length];
	});
	const sizes = { xs: 'size-5 text-[9px]', sm: 'size-6 text-[10px]', md: 'size-8 text-xs', lg: 'size-10 text-sm' };
</script>

<span
	class={cn(
		'inline-flex shrink-0 items-center justify-center rounded-full font-semibold select-none',
		sizes[size],
		tone,
		className
	)}
	title={name}
>
	{initials(name)}
</span>
