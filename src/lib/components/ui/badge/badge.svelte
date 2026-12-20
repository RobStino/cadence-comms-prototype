<script lang="ts" module>
	import { tv, type VariantProps } from 'tailwind-variants';

	export const badgeVariants = tv({
		base: 'inline-flex w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-px text-[11px] font-medium leading-4 [&>svg]:pointer-events-none [&>svg]:size-3',
		variants: {
			variant: {
				default: 'border-transparent bg-primary text-primary-foreground',
				secondary: 'border-transparent bg-secondary text-secondary-foreground',
				outline: 'border-border bg-background text-foreground/80',
				muted: 'border-transparent bg-muted text-muted-foreground',
				brand: 'border-transparent bg-brand/10 text-brand',
				success: 'border-transparent bg-emerald-500/10 text-emerald-700',
				warning: 'border-transparent bg-amber-500/12 text-amber-700',
				danger: 'border-transparent bg-red-500/10 text-red-700',
				info: 'border-transparent bg-sky-500/10 text-sky-700',
				violet: 'border-transparent bg-violet-500/10 text-violet-700'
			}
		},
		defaultVariants: { variant: 'default' }
	});

	export type BadgeVariant = VariantProps<typeof badgeVariants>['variant'];
</script>

<script lang="ts">
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '$lib/utils';

	let {
		ref = $bindable(null),
		href,
		class: className,
		variant = 'default',
		children,
		...restProps
	}: WithElementRef<HTMLAnchorAttributes> & { variant?: BadgeVariant } = $props();
</script>

<svelte:element
	this={href ? 'a' : 'span'}
	bind:this={ref}
	data-slot="badge"
	{href}
	class={cn(badgeVariants({ variant }), className)}
	{...restProps}
>
	{@render children?.()}
</svelte:element>
