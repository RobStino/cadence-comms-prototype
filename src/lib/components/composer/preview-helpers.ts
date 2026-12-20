import type { Employee, MessageBlock } from '$lib/types';
import { ORG_SENDER_NAME } from '$lib/data/clock';

export const shortTitle = (t: string) =>
	t.replace('Chief Executive Officer', 'CEO').replace('Chief Financial Officer', 'CFO').replace('Chief People Officer', 'CPO');

export function attribution(leader: Employee | undefined): string {
	return leader ? `Sent by ${ORG_SENDER_NAME} on behalf of ${leader.name} · ${shortTitle(leader.title)}` : `Sent by ${ORG_SENDER_NAME}`;
}

export function formatEvent(dt: string): string {
	if (!dt) return 'Date TBC';
	const d = new Date(`${dt.slice(0, 16)}:00`);
	if (Number.isNaN(d.getTime())) return dt;
	return d.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' ET';
}

export const CALLOUT_EMOJI = { info: 'ℹ️', warning: '⚠️', success: '✅' } as const;

/** Mock live tallies for interactive blocks (so clicks feel real). */
export function seedVotes(b: MessageBlock & { type: 'poll' }): number[] {
	return b.options.map((_, i) => ((b.id.charCodeAt(b.id.length - 1) + i * 7) % 9) + 2);
}
