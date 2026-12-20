/** Small shared class strings for the planning views. */
export const selectClass =
	'h-8 w-full rounded-md border border-input bg-background px-2 text-[13px] shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30';

export const ALERT_META = {
	fatigue: { label: 'Fatigue', tone: 'border-amber-200 bg-amber-50 text-amber-800' },
	topic: { label: 'Topic collision', tone: 'border-violet-200 bg-violet-50 text-violet-800' },
	holiday: { label: 'Holiday send', tone: 'border-rose-200 bg-rose-50 text-rose-700' },
	weekend: { label: 'Weekend send', tone: 'border-orange-200 bg-orange-50 text-orange-800' },
	quiet: { label: 'Quiet period', tone: 'border-zinc-200 bg-zinc-100 text-zinc-700' }
} as const;

export const LOAD_META = {
	light: { label: 'Light load', bar: 'bg-emerald-500', text: 'text-emerald-700' },
	moderate: { label: 'Moderate load', bar: 'bg-amber-500', text: 'text-amber-700' },
	heavy: { label: 'Heavy load', bar: 'bg-red-500', text: 'text-red-700' }
} as const;

export interface FilterOption<V extends string = string> {
	value: V;
	label: string;
	hint?: string;
	group?: string;
}
