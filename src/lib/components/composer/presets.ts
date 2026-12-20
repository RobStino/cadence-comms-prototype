/** CMP-4 message formats: realistic starting points for each kind of comms. */
import type { ChannelPlan, MessageBlockInput, MessageFormat, ReplyRouting } from '$lib/types';
import { AUDIENCE_IDS as A } from '$lib/data/audiences';
import { LEADERS } from '$lib/data/employees';

export interface Preset {
	format: MessageFormat;
	description: string;
	emoji: string;
	title: string;
	subject: string;
	audienceId: string;
	leaderId: string | null;
	replyRouting: ReplyRouting;
	channels: Pick<ChannelPlan, 'slack' | 'teams' | 'email'>;
	tags: string[];
	blocks: MessageBlockInput[];
}

export const PRESETS: Preset[] = [
	{
		format: 'ceo_note',
		description: 'Personal note from the CEO, sent via the app on their behalf',
		emoji: '✉️',
		title: 'A note from Maya',
		subject: 'A note from Maya on the year ahead',
		audienceId: A.allEmployees,
		leaderId: LEADERS.ceo,
		replyRouting: 'assistant',
		channels: { slack: true, teams: true, email: true },
		tags: ['leadership'],
		blocks: [
			{ type: 'headline', text: 'Looking ahead to 2027', size: 'lg' },
			{ type: 'richtext', text: 'Hi {{first_name}},\n\nAs we close out the year, I want to share three priorities that will shape 2027:\n- **Customers first** — every team owns one customer outcome\n- **Fewer, bigger bets** — we’re focusing on four product areas\n- **Grow our people** — a new career framework lands in Q1' },
			{ type: 'quote', text: 'The best work of our careers is still ahead of us.', attribution: 'Maya Lin, CEO' },
			{ type: 'button', label: 'Read the 2027 plan', url: 'https://intranet.northstarlabs.com/2027-plan', tracked: true, style: 'primary' },
			{ type: 'acknowledge', prompt: 'Let Maya know you’ve read this', label: 'Got it' }
		]
	},
	{
		format: 'announcement',
		description: 'Company or team news with one clear call to action',
		emoji: '📣',
		title: 'Announcing the new Insights dashboard',
		subject: 'New: the Insights dashboard is live',
		audienceId: A.allEmployees,
		leaderId: null,
		replyRouting: 'shared_mailbox',
		channels: { slack: true, teams: true, email: true },
		tags: ['launch'],
		blocks: [
			{ type: 'headline', text: 'Meet the new Insights dashboard', size: 'lg' },
			{ type: 'image', url: '/samples/chart.svg', alt: 'Insights dashboard showing weekly growth by region', caption: 'Insights, live for every team today' },
			{ type: 'richtext', text: 'Starting today, everyone in **{{team}}** can see real-time metrics for their area — no more waiting for the monthly report.' },
			{ type: 'button', label: 'Open Insights', url: 'https://intranet.northstarlabs.com/insights', tracked: true, style: 'primary' }
		]
	},
	{
		format: 'regular_update',
		description: 'Weekly or monthly digest of what’s happening',
		emoji: '🗞️',
		title: 'Monthly company update',
		subject: 'Northstar this month: wins, numbers and what’s next',
		audienceId: A.allEmployees,
		leaderId: null,
		replyRouting: 'shared_mailbox',
		channels: { slack: true, teams: true, email: true },
		tags: ['all-hands'],
		blocks: [
			{ type: 'headline', text: 'This month at Northstar', size: 'lg' },
			{ type: 'richtext', text: '**Wins**\n- Closed 14 new enterprise customers\n- v4.2 shipped to 100% of accounts\n\n**Coming up**\n- Q1 planning kicks off Jan 6\n- New hire cohort starts Jan 11' },
			{ type: 'divider' },
			{ type: 'link', label: 'Full update on the intranet', url: 'https://intranet.northstarlabs.com/updates/december', tracked: true },
			{ type: 'rating', question: 'How useful was this update?', lowLabel: 'Not useful', highLabel: 'Very useful' }
		]
	},
	{
		format: 'policy_update',
		description: 'Change to a policy that people must read and acknowledge',
		emoji: '📋',
		title: 'Updated travel & expense policy',
		subject: 'Action needed: updated travel & expense policy',
		audienceId: A.allEmployees,
		leaderId: null,
		replyRouting: 'shared_mailbox',
		channels: { slack: true, teams: true, email: true },
		tags: ['policy'],
		blocks: [
			{ type: 'headline', text: 'Travel & expense policy: what’s changing', size: 'lg' },
			{ type: 'callout', tone: 'warning', title: 'Effective Feb 1', text: 'All trips over $2,500 now need pre-approval in Workday.' },
			{ type: 'richtext', text: 'What changes for you:\n- Book through Navan for automatic policy checks\n- Submit receipts within **30 days**\n- Per-diem rates updated for {{location}}' },
			{ type: 'button', label: 'Read the full policy', url: 'https://intranet.northstarlabs.com/policies/travel', tracked: true, style: 'primary' },
			{ type: 'acknowledge', prompt: 'Confirm you’ve read the updated policy', label: 'I’ve read it' }
		]
	},
	{
		format: 'event_invite',
		description: 'Invite with date, location and RSVP',
		emoji: '🎉',
		title: 'Q1 All-Hands invite',
		subject: 'You’re invited: Q1 All-Hands, Jan 14',
		audienceId: A.allEmployees,
		leaderId: null,
		replyRouting: 'shared_mailbox',
		channels: { slack: true, teams: true, email: true },
		tags: ['all-hands', 'events'],
		blocks: [
			{ type: 'image', url: '/samples/event.svg', alt: 'Calendar illustration highlighting January 14', caption: '' },
			{ type: 'headline', text: 'Join us for the Q1 All-Hands', size: 'lg' },
			{ type: 'richtext', text: 'Maya and the leadership team will walk through the 2027 plan, followed by open Q&A. Join from {{location}} or on the livestream.' },
			{ type: 'rsvp', eventTitle: 'Q1 All-Hands', eventDate: '2027-01-14T16:00', eventLocation: 'NYC HQ + livestream' },
			{ type: 'poll', question: 'What should we cover in Q&A?', options: ['2027 strategy', 'Compensation & careers', 'Product roadmap', 'Hybrid work'], anonymous: true }
		]
	},
	{
		format: 'incident_notice',
		description: 'Timely notice of an outage or disruption',
		emoji: '🚨',
		title: 'Service disruption: VPN',
		subject: 'Incident: VPN connectivity degraded',
		audienceId: A.allEmployees,
		leaderId: null,
		replyRouting: 'no_reply',
		channels: { slack: true, teams: true, email: false },
		tags: ['security', 'operations'],
		blocks: [
			{ type: 'callout', tone: 'warning', title: 'Ongoing incident', text: 'VPN connections are intermittently failing for some users in EMEA. IT is investigating.' },
			{ type: 'richtext', text: '**What to do now**\n- Use the web apps directly (no VPN needed for Google Workspace, Slack, Zoom)\n- Don’t reinstall the VPN client\n\nNext update by **2:00pm ET**.' },
			{ type: 'link', label: 'Live status page', url: 'https://status.northstarlabs.com', tracked: false },
			{ type: 'acknowledge', prompt: 'Tap to confirm you’ve seen this', label: 'Seen' }
		]
	},
	{
		format: 'survey_ask',
		description: 'Quick pulse or survey request',
		emoji: '📊',
		title: 'Pulse check: hybrid work',
		subject: '2 minutes: tell us how hybrid work is going',
		audienceId: A.allEmployees,
		leaderId: null,
		replyRouting: 'shared_mailbox',
		channels: { slack: true, teams: true, email: true },
		tags: ['performance'],
		blocks: [
			{ type: 'headline', text: 'How is hybrid working for you, {{first_name}}?', size: 'md' },
			{ type: 'richtext', text: 'Two quick questions — responses are **anonymous** and shared only in aggregate.' },
			{ type: 'rating', question: 'How well does your current setup support focused work?', lowLabel: 'Poorly', highLabel: 'Very well' },
			{ type: 'poll', question: 'How many days in the office suits you best?', options: ['0–1 days', '2 days', '3 days', '4+ days'], anonymous: true }
		]
	},
	{
		format: 'reminder',
		description: 'Short nudge before a deadline',
		emoji: '⏰',
		title: 'Reminder: expense deadline',
		subject: 'Reminder: submit December expenses by Jan 5',
		audienceId: A.allEmployees,
		leaderId: null,
		replyRouting: 'shared_mailbox',
		channels: { slack: true, teams: true, email: false },
		tags: ['operations'],
		blocks: [
			{ type: 'callout', tone: 'info', title: 'Due Jan 5', text: 'Submit December expenses in Workday so they’re paid in the January cycle.' },
			{ type: 'button', label: 'Open Workday', url: 'https://northstar.workday.com/expenses', tracked: true, style: 'primary' },
			{ type: 'acknowledge', prompt: 'Already done?', label: 'Done ✓' }
		]
	}
];
