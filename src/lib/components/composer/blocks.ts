/** Portable block set (CMP-2): factories, personas, merge fields & markdown-lite rendering. */
import type { BlockType, BlockVariant, MessageBlock, MessageBlockInput } from '$lib/types';
import { newId } from '$lib/data/audience-engine';

export const BLOCK_GROUPS: { label: string; types: BlockType[] }[] = [
	{ label: 'Content', types: ['headline', 'richtext', 'image', 'callout', 'quote', 'divider'] },
	{ label: 'Actions', types: ['button', 'link'] },
	{ label: 'Interactions', types: ['acknowledge', 'poll', 'rating', 'rsvp'] }
];

export const BLOCK_DESCRIPTIONS: Record<BlockType, string> = {
	headline: 'Large title line',
	richtext: 'Bold, italic, bullets, merge fields',
	image: 'Picture with alt text',
	callout: 'Info / warning / success box',
	quote: 'Pull quote with attribution',
	button: 'Primary call to action',
	link: 'Inline tracked link',
	divider: 'Horizontal rule',
	acknowledge: '“Got it” confirmation',
	poll: 'Single-choice question',
	rating: '1–5 scale',
	rsvp: 'Yes / Maybe / No for an event'
};

export function makeBlock(type: BlockType): MessageBlock {
	const id = newId('blk');
	const defaults: Record<BlockType, MessageBlockInput> = {
		headline: { type: 'headline', text: 'A clear, specific headline', size: 'lg' },
		richtext: { type: 'richtext', text: 'Hi {{first_name}} — write a short, scannable paragraph. Use **bold** for the one thing people must remember.' },
		image: { type: 'image', url: '/samples/office.svg', alt: '', caption: '' },
		callout: { type: 'callout', tone: 'info', title: 'Good to know', text: 'A short note that deserves extra attention.' },
		quote: { type: 'quote', text: 'A memorable line that captures the message.', attribution: 'Maya Lin, CEO' },
		button: { type: 'button', label: 'Learn more', url: 'https://intranet.northstarlabs.com/', tracked: true, style: 'primary' },
		link: { type: 'link', label: 'Read the details', url: 'https://intranet.northstarlabs.com/', tracked: true },
		divider: { type: 'divider' },
		acknowledge: { type: 'acknowledge', prompt: 'Please confirm you’ve read this', label: 'Got it' },
		poll: { type: 'poll', question: 'Which option works best for you?', options: ['Option A', 'Option B', 'Option C'], anonymous: true },
		rating: { type: 'rating', question: 'How useful was this update?', lowLabel: 'Not useful', highLabel: 'Very useful' },
		rsvp: { type: 'rsvp', eventTitle: 'Team event', eventDate: '2027-01-14T16:00', eventLocation: 'NYC HQ + Zoom' }
	};
	return { ...defaults[type], id } as MessageBlock;
}

export const withIds = (list: MessageBlockInput[]): MessageBlock[] =>
	list.map((b) => ({ ...b, id: newId('blk') }) as MessageBlock);

export const isInteractive = (b: MessageBlock) => ['acknowledge', 'poll', 'rating', 'rsvp'].includes(b.type);

// ── Sample images ───────────────────────────────────────────────────────────

export const SAMPLE_IMAGES = [
	{ url: '/samples/office.svg', label: 'Office', alt: 'Illustration of the Northstar office skyline' },
	{ url: '/samples/chart.svg', label: 'Chart', alt: 'Bar chart showing steady quarter-over-quarter growth' },
	{ url: '/samples/team.svg', label: 'Team', alt: 'Illustration of four colleagues around a table' },
	{ url: '/samples/event.svg', label: 'Event', alt: 'Calendar illustration with an event date highlighted' }
];

/** Relative sample paths live under the app's base path. */
export function resolveImage(url: string, base: string): string {
	return url.startsWith('/') ? `${base}${url}` : url;
}

// ── Personalization (CMP-8) ─────────────────────────────────────────────────

export const MERGE_FIELDS = [
	{ key: 'first_name', label: 'First name' },
	{ key: 'team', label: 'Team' },
	{ key: 'location', label: 'Location' }
] as const;

export interface Persona {
	id: string;
	name: string;
	firstName: string;
	title: string;
	team: string;
	department: string;
	location: string;
	isManager: boolean;
}

export const PERSONAS: Persona[] = [
	{ id: 'p_sarah', name: 'Sarah Chen', firstName: 'Sarah', title: 'Senior Software Engineer', team: 'Platform', department: 'Engineering', location: 'San Francisco', isManager: false },
	{ id: 'p_liam', name: 'Liam O’Connor', firstName: 'Liam', title: 'Account Executive', team: 'EMEA Sales', department: 'Sales', location: 'Dublin', isManager: false },
	{ id: 'p_amara', name: 'Amara Okoye', firstName: 'Amara', title: 'Engineering Manager', team: 'Infrastructure', department: 'Engineering', location: 'London', isManager: true },
	{ id: 'p_kenji', name: 'Kenji Watanabe', firstName: 'Kenji', title: 'Customer Success Lead', team: 'APAC Success', department: 'Customer Success', location: 'Singapore', isManager: true },
	{ id: 'p_rosa', name: 'Rosa Martínez', firstName: 'Rosa', title: 'Warehouse Associate', team: 'Fulfilment', department: 'Operations & IT', location: 'Austin', isManager: false },
	{ id: 'p_ben', name: 'Ben Fischer', firstName: 'Ben', title: 'Product Designer (Contractor)', team: 'Design Systems', department: 'Product & Design', location: 'Berlin', isManager: false }
];

export function resolveMerge(text: string, p: Persona): string {
	return text.replace(/\{\{\s*(first_name|team|location)\s*\}\}/g, (_, k: string) =>
		k === 'first_name' ? p.firstName : k === 'team' ? p.team : p.location
	);
}

export function visibleFor(b: MessageBlock, variant: 'managers' | 'non_managers'): boolean {
	return !b.variant || b.variant === 'all' || b.variant === variant;
}

export const VARIANT_LABELS: Record<BlockVariant, string> = {
	all: 'Everyone',
	managers: 'Managers only',
	non_managers: 'Non-managers only'
};

// ── Markdown-lite ───────────────────────────────────────────────────────────

const esc = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(s: string, p: Persona): string {
	let out = esc(s);
	out = out.replace(/\{\{\s*(first_name|team|location)\s*\}\}/g, (_, k: string) => {
		const v = k === 'first_name' ? p.firstName : k === 'team' ? p.team : p.location;
		return `<span class="merge" title="{{${k}}}">${esc(v)}</span>`;
	});
	out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
	out = out.replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<em>$2</em>');
	out = out.replace(/(^|\s)_(?!\s)(.+?)_/g, '$1<em>$2</em>');
	return out;
}

/** Escape-first markdown-lite: **bold**, *italic*, "- " bullets, merge fields. Safe for {@html}. */
export function renderRich(text: string, p: Persona): string {
	const lines = text.split('\n');
	const html: string[] = [];
	let list: string[] = [];
	const flush = () => {
		if (list.length) html.push(`<ul>${list.map((l) => `<li>${l}</li>`).join('')}</ul>`);
		list = [];
	};
	for (const raw of lines) {
		const m = raw.match(/^\s*[-•]\s+(.*)$/);
		if (m) list.push(inline(m[1]!, p));
		else {
			flush();
			if (raw.trim()) html.push(`<p>${inline(raw, p)}</p>`);
		}
	}
	flush();
	return html.join('');
}

/** Plain text (no markup) with merge fields resolved — used for Teams mobile / notifications. */
export function plain(text: string, p: Persona): string {
	return resolveMerge(text, p).replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1');
}

export function hostOf(url: string): string | null {
	try {
		return new URL(url).hostname.replace(/^www\./, '');
	} catch {
		return null;
	}
}

export function trackedUrl(url: string, blockId: string): string {
	const h = hostOf(url) ?? 'link';
	return `https://go.northstarlabs.com/t/${blockId.slice(-6)}?to=${h}`;
}
