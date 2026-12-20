/** Shared vocabulary: labels, colours and ordering used across Calendar, Board, List & Composer. */
import type {
	BlockType,
	ChannelKey,
	ConfirmationTier,
	MessageFormat,
	MessageStatus,
	MomentKind,
	ReplyRouting
} from '$lib/types';

export interface StatusMeta {
	label: string;
	/** Tailwind classes for dot / pill. */
	dot: string;
	pill: string;
	/** Moving a card into this column requires a flow (CAL-18). */
	gated: boolean;
}

export const STATUS_ORDER: MessageStatus[] = ['draft', 'in_review', 'approved', 'scheduled', 'sent', 'cancelled'];
export const BOARD_COLUMNS: MessageStatus[] = ['draft', 'in_review', 'approved', 'scheduled', 'sent'];

export const STATUS_META: Record<MessageStatus, StatusMeta> = {
	draft: { label: 'Draft', dot: 'bg-status-draft', pill: 'bg-zinc-100 text-zinc-700 border-zinc-200', gated: false },
	in_review: { label: 'In review', dot: 'bg-status-review', pill: 'bg-amber-50 text-amber-800 border-amber-200', gated: false },
	approved: { label: 'Approved', dot: 'bg-status-approved', pill: 'bg-sky-50 text-sky-800 border-sky-200', gated: true },
	scheduled: { label: 'Scheduled', dot: 'bg-status-scheduled', pill: 'bg-violet-50 text-violet-800 border-violet-200', gated: true },
	sent: { label: 'Sent', dot: 'bg-status-sent', pill: 'bg-emerald-50 text-emerald-800 border-emerald-200', gated: true },
	cancelled: { label: 'Cancelled', dot: 'bg-status-cancelled', pill: 'bg-red-50 text-red-700 border-red-200 line-through', gated: false }
};

export const FORMAT_LABELS: Record<MessageFormat, string> = {
	ceo_note: 'CEO note',
	announcement: 'Announcement',
	regular_update: 'Regular update',
	policy_update: 'Policy update',
	event_invite: 'Event invite',
	incident_notice: 'Incident notice',
	survey_ask: 'Survey ask',
	reminder: 'Reminder'
};

export const CHANNEL_LABELS: Record<ChannelKey, string> = {
	slack: 'Slack',
	teams: 'Teams',
	email: 'Email'
};

export const BLOCK_LABELS: Record<BlockType, string> = {
	headline: 'Headline',
	richtext: 'Text',
	image: 'Image',
	callout: 'Callout',
	quote: 'Quote',
	button: 'Button',
	link: 'Link',
	divider: 'Divider',
	acknowledge: 'Acknowledge',
	poll: 'Poll',
	rating: 'Rating',
	rsvp: 'RSVP'
};

export const REPLY_ROUTING_LABELS: Record<ReplyRouting, string> = {
	shared_mailbox: 'Shared comms mailbox',
	assistant: 'Leader’s assistant',
	leader: 'Leader directly',
	no_reply: 'No-reply (auto-response)'
};

export const TIER_META: Record<ConfirmationTier, { label: string; requirement: string; tone: string }> = {
	1: { label: 'Author sends', requirement: 'You can send this yourself.', tone: 'bg-zinc-100 text-zinc-700' },
	2: { label: 'Approval', requirement: 'One approver must sign off before sending.', tone: 'bg-sky-50 text-sky-800' },
	3: { label: 'Verified approval', requirement: 'Approver re-verifies links and audience with a second factor.', tone: 'bg-amber-50 text-amber-800' },
	4: { label: 'Dual control', requirement: 'Two separate confirmers must approve.', tone: 'bg-orange-50 text-orange-800' },
	5: { label: 'Sender confirmation', requirement: 'The named leader confirms from their own device.', tone: 'bg-red-50 text-red-700' }
};

export const MOMENT_META: Record<MomentKind, { label: string; tone: string }> = {
	all_hands: { label: 'All-hands', tone: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
	earnings: { label: 'Earnings', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
	launch: { label: 'Launch', tone: 'bg-violet-50 text-violet-700 border-violet-200' },
	benefits: { label: 'Benefits', tone: 'bg-teal-50 text-teal-700 border-teal-200' },
	holiday: { label: 'Holiday', tone: 'bg-rose-50 text-rose-700 border-rose-200' },
	event: { label: 'Event', tone: 'bg-sky-50 text-sky-700 border-sky-200' },
	quiet_period: { label: 'Quiet period', tone: 'bg-zinc-100 text-zinc-600 border-zinc-200' },
	deadline: { label: 'Deadline', tone: 'bg-amber-50 text-amber-800 border-amber-200' }
};
