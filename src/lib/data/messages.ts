/**
 * Seeded comms plan for Dec 2026 – Jan 2027, centred on Sunday Dec 20, 2026.
 *
 * Deliberate scenarios baked in:
 *  - Dec 21: unapproved (in review) message to US managers sending in <24h → at risk
 *  - Dec 22: three messages hit Engineering on the same day → fatigue warning
 *  - Dec 25 / Dec 26: Christmas Day & Boxing Day (Saturday) → holiday/weekend risk
 *  - Jan 6: two benefits messages to All Employees → topic collision
 *  - Protected tags (M&A, financial results, layoffs) → Tier 4 dual control
 *  - Leader-via-app senders → Tier 5 sender confirmation
 */
import type {
	ChannelPlan,
	CompanyMoment,
	Message,
	MessageBlock,
	MessageBlockInput,
	PlaceholderItem,
	SenderIdentity
} from '$lib/types';
import { AUDIENCE_IDS as A } from './audiences';
import { ORG_SENDER_NAME } from './clock';
import { LEADERS as L } from './employees';

export const PROTECTED_TAGS = ['M&A', 'financial results', 'layoffs'] as const;

export const KNOWN_LINK_DOMAINS = [
	'northstarlabs.com',
	'intranet.northstarlabs.com',
	'northstar.workday.com',
	'docs.google.com',
	'zoom.us',
	'northstarlabs.zoom.us'
];

export const SUGGESTED_TAGS = [
	'all-hands',
	'benefits',
	'engineering',
	'events',
	'hackathon',
	'holidays',
	'it-policy',
	'launch',
	'leadership',
	'onboarding',
	'operations',
	'performance',
	'policy',
	'sales',
	'security',
	'v4.2',
	...PROTECTED_TAGS
];

// ── small builders ──────────────────────────────────────────────────────────

const ch = (slack: boolean, teams: boolean, email: boolean, emailFallback = true): ChannelPlan => ({
	slack,
	teams,
	email,
	emailFallback,
	strategy: 'all'
});

const org = (approvedById: string | null, extra: Partial<SenderIdentity> = {}): SenderIdentity => ({
	type: 'organization',
	organizationName: ORG_SENDER_NAME,
	leaderId: null,
	preparedById: L.commsLead,
	approvedById,
	replyRouting: 'shared_mailbox',
	replyAddress: 'comms@northstarlabs.com',
	...extra
});

const leader = (
	leaderId: string,
	approvedById: string | null,
	extra: Partial<SenderIdentity> = {}
): SenderIdentity => ({
	type: 'leader_via_app',
	organizationName: ORG_SENDER_NAME,
	leaderId,
	preparedById: L.commsLead,
	approvedById,
	replyRouting: 'leader',
	...extra
});

function blocks(id: string, list: MessageBlockInput[]): MessageBlock[] {
	return list.map((b, i) => ({ ...b, id: `${id}_b${i + 1}` }) as MessageBlock);
}

type Seed = Omit<Message, 'createdAt' | 'updatedAt' | 'recurrence' | 'metrics' | 'approvals' | 'recipientLocalTime'> &
	Partial<Pick<Message, 'createdAt' | 'updatedAt' | 'recurrence' | 'metrics' | 'approvals' | 'recipientLocalTime'>>;

const msg = (s: Seed): Message => ({
	createdAt: '2026-12-01T09:00',
	updatedAt: '2026-12-18T16:20',
	recurrence: null,
	metrics: null,
	approvals: [],
	recipientLocalTime: false,
	...s
});

// ── Messages ────────────────────────────────────────────────────────────────

export const seedMessages: Message[] = [
	msg({
		id: 'msg_eng_q4_update',
		title: 'Q4 Engineering org update',
		subject: 'Engineering in Q4: what we shipped and what’s next',
		format: 'ceo_note',
		status: 'sent',
		audienceId: A.allEngineering,
		channelPlan: ch(true, false, true),
		scheduledAt: '2026-12-15T10:00',
		sender: leader(L.vpEngineering, L.cpo),
		tags: ['engineering', 'leadership'],
		ownerId: L.commsLead,
		approvals: [
			{ approverId: L.cpo, role: 'approver', status: 'approved', at: '2026-12-14T15:12' },
			{ approverId: L.vpEngineering, role: 'sender', status: 'approved', at: '2026-12-14T17:40' }
		],
		metrics: { delivered: 211, opened: 176, clicked: 64, acknowledged: 152 },
		blocks: blocks('msg_eng_q4_update', [
			{ type: 'headline', text: 'Q4 in Engineering', size: 'lg' },
			{ type: 'richtext', text: 'Hi {{first_name}} — a quick look back at a big quarter. We migrated **92% of traffic** to the new edge platform, cut p95 latency by 38%, and shipped v4.2 to beta.' },
			{ type: 'quote', text: 'The way Platform and Product Engineering partnered on the migration is the model for 2027.', attribution: 'David Okafor, VP Engineering' },
			{ type: 'button', label: 'Read the full Q4 review', url: 'https://intranet.northstarlabs.com/eng/q4-review', tracked: true, style: 'primary' },
			{ type: 'acknowledge', prompt: 'Let us know you’ve read this', label: 'Got it' }
		])
	}),
	msg({
		id: 'msg_oe_closes',
		title: 'Open Enrollment closes Friday',
		subject: 'Reminder: Open Enrollment closes Friday, Dec 18',
		format: 'reminder',
		status: 'sent',
		audienceId: A.allEmployees,
		channelPlan: ch(true, true, true),
		scheduledAt: '2026-12-16T11:00',
		recipientLocalTime: true,
		sender: org(L.cpo, { organizationName: 'Northstar People Team' }),
		tags: ['benefits'],
		ownerId: L.commsManager,
		approvals: [{ approverId: L.cpo, role: 'approver', status: 'approved', at: '2026-12-15T10:02' }],
		metrics: { delivered: 591, opened: 448, clicked: 301, acknowledged: 0 },
		blocks: blocks('msg_oe_closes', [
			{ type: 'headline', text: 'Two days left to choose your 2027 benefits', size: 'md' },
			{ type: 'callout', tone: 'warning', title: 'Deadline', text: 'Open Enrollment closes **Friday, Dec 18 at 11:59pm local time**. If you do nothing, your current elections roll over (except FSA).' },
			{ type: 'button', label: 'Review my elections', url: 'https://northstar.workday.com/benefits', tracked: true, style: 'primary' }
		])
	}),
	msg({
		id: 'msg_product_changelog',
		title: 'Weekly Product Changelog',
		subject: 'This week in Product',
		format: 'regular_update',
		status: 'scheduled',
		audienceId: A.allEmployees,
		channelPlan: ch(true, true, false, true),
		scheduledAt: '2026-12-03T15:00',
		recurrence: { frequency: 'weekly', weekday: 4, until: '2027-01-28', skipDates: ['2026-12-24', '2026-12-31'] },
		sender: org(L.vpProduct, { organizationName: 'Northstar Product' }),
		tags: ['launch'],
		ownerId: L.commsManager,
		approvals: [{ approverId: L.vpProduct, role: 'approver', status: 'approved', at: '2026-11-28T09:30' }],
		metrics: { delivered: 589, opened: 402, clicked: 133, acknowledged: 0 },
		blocks: blocks('msg_product_changelog', [
			{ type: 'headline', text: 'This week in Product', size: 'md' },
			{ type: 'richtext', text: 'The highlights from every product squad, in two minutes.' },
			{ type: 'link', label: 'Full changelog', url: 'https://intranet.northstarlabs.com/product/changelog', tracked: true },
			{ type: 'rating', question: 'How useful was this week’s update?', lowLabel: 'Not useful', highLabel: 'Very useful' }
		])
	}),
	msg({
		id: 'msg_eng_digest',
		title: 'Monday Engineering Digest',
		subject: 'Engineering Digest',
		format: 'regular_update',
		status: 'scheduled',
		audienceId: A.allEngineering,
		channelPlan: ch(true, false, false, true),
		scheduledAt: '2026-11-30T09:00',
		recurrence: { frequency: 'weekly', weekday: 1, until: null, skipDates: ['2026-12-28'] },
		sender: org(null, { organizationName: 'Northstar Engineering', preparedById: L.commsManager }),
		tags: ['engineering'],
		ownerId: L.commsManager,
		blocks: blocks('msg_eng_digest', [
			{ type: 'headline', text: 'Engineering Digest', size: 'md' },
			{ type: 'richtext', text: 'Incidents, RFCs in review, and shout-outs from the week.' },
			{ type: 'link', label: 'Open the digest', url: 'https://intranet.northstarlabs.com/eng/digest', tracked: true }
		])
	}),
	msg({
		id: 'msg_holiday_coverage',
		title: 'Holiday office hours & on-call coverage',
		subject: 'Holiday office hours, IT help and on-call coverage',
		format: 'announcement',
		status: 'sent',
		audienceId: A.allEmployees,
		channelPlan: ch(true, true, true),
		scheduledAt: '2026-12-18T14:00',
		sender: org(L.vpOperations, { organizationName: 'Northstar Workplace & IT' }),
		tags: ['operations', 'holidays'],
		ownerId: L.commsLead,
		approvals: [{ approverId: L.vpOperations, role: 'approver', status: 'approved', at: '2026-12-17T12:00' }],
		metrics: { delivered: 591, opened: 371, clicked: 88, acknowledged: 0 },
		blocks: blocks('msg_holiday_coverage', [
			{ type: 'headline', text: 'Holiday hours: Dec 24 – Jan 1', size: 'md' },
			{ type: 'richtext', text: 'Offices close at 1pm local time on Dec 24 and reopen Jan 4. IT Service Desk runs a reduced rota — see coverage by region below.' },
			{ type: 'link', label: 'Holiday coverage by region', url: 'https://intranet.northstarlabs.com/it/holiday-coverage', tracked: true }
		])
	}),
	msg({
		id: 'msg_london_party',
		title: 'London office party logistics',
		subject: 'London end-of-year party: venue & timings',
		format: 'event_invite',
		status: 'cancelled',
		audienceId: A.emeaApac,
		channelPlan: ch(true, false, true),
		scheduledAt: '2026-12-17T12:00',
		sender: org(null, { preparedById: L.commsManager }),
		tags: ['events'],
		ownerId: L.commsManager,
		notes: 'Cancelled — audience was wrong (should be London office only). Replaced by a Slack channel post.',
		blocks: blocks('msg_london_party', [
			{ type: 'headline', text: 'London end-of-year party', size: 'md' },
			{ type: 'rsvp', eventTitle: 'London end-of-year party', eventDate: '2026-12-18T18:30', eventLocation: 'The Gantry, Shoreditch' }
		])
	}),
	msg({
		id: 'msg_review_deadline',
		title: 'Year-end reviews: manager deadline',
		subject: 'Action needed: submit year-end reviews by Dec 23',
		format: 'reminder',
		status: 'in_review',
		audienceId: A.usManagersExclLeave,
		channelPlan: ch(true, true, true),
		scheduledAt: '2026-12-21T09:00',
		sender: org(null, { organizationName: 'Northstar People Team' }),
		tags: ['performance'],
		ownerId: L.commsLead,
		approvals: [{ approverId: L.cpo, role: 'approver', status: 'pending', at: null }],
		notes: 'Waiting on Priya to approve. Sends Monday 9am — at risk.',
		blocks: blocks('msg_review_deadline', [
			{ type: 'headline', text: 'Year-end reviews are due Wednesday', size: 'md' },
			{ type: 'richtext', text: 'Hi {{first_name}}, please submit reviews for your direct reports by **Wednesday, Dec 23**. Calibration starts Jan 5.' },
			{ type: 'button', label: 'Open reviews in Workday', url: 'https://northstar.workday.com/performance', tracked: true, style: 'primary' },
			{ type: 'acknowledge', prompt: 'Confirm you’ve seen the deadline', label: 'Got it' }
		])
	}),
	msg({
		id: 'msg_v42_launch',
		title: 'v4.2 launch: what’s shipping',
		subject: 'v4.2 is live — here’s what shipped',
		format: 'announcement',
		status: 'scheduled',
		audienceId: A.allEngineering,
		channelPlan: ch(true, false, true),
		scheduledAt: '2026-12-22T11:00',
		sender: org(L.vpProduct, { organizationName: 'Northstar Product' }),
		tags: ['launch', 'v4.2', 'engineering'],
		ownerId: L.commsManager,
		approvals: [{ approverId: L.vpProduct, role: 'approver', status: 'approved', at: '2026-12-18T11:05' }],
		blocks: blocks('msg_v42_launch', [
			{ type: 'headline', text: 'v4.2 is live 🚀', size: 'lg' },
			{ type: 'image', url: '/samples/chart.svg', alt: '', caption: 'The new Insights dashboard' },
			{ type: 'richtext', text: 'Workflow automations, the new Insights dashboard and SSO for every plan. Huge thanks to the 14 squads who made it happen.' },
			{ type: 'button', label: 'See release notes', url: 'https://intranet.northstarlabs.com/releases/4-2', tracked: true, style: 'primary' }
		])
	}),
	msg({
		id: 'msg_hackathon_rsvp',
		title: 'Engineering Hackathon — RSVP',
		subject: 'Hack Week is back: Jan 11–12. RSVP now',
		format: 'event_invite',
		status: 'in_review',
		audienceId: A.allEngineering,
		channelPlan: ch(true, false, true),
		scheduledAt: '2026-12-22T14:00',
		sender: leader(L.vpEngineering, null),
		tags: ['hackathon', 'events', 'engineering'],
		ownerId: L.commsManager,
		approvals: [
			{ approverId: L.cpo, role: 'approver', status: 'approved', at: '2026-12-19T10:00' },
			{ approverId: L.vpEngineering, role: 'sender', status: 'pending', at: null }
		],
		blocks: blocks('msg_hackathon_rsvp', [
			{ type: 'headline', text: 'Hack Week 2027', size: 'lg' },
			{ type: 'richtext', text: 'Two days, no roadmaps. Pitch ideas in #hackweek and form teams before Jan 8.' },
			{ type: 'rsvp', eventTitle: 'Engineering Hackathon', eventDate: '2027-01-11T09:30', eventLocation: 'All offices + Zoom' },
			{ type: 'poll', question: 'Which theme should win?', options: ['AI-free productivity', 'Customer delight', 'Internal tooling'], anonymous: true }
		])
	}),
	msg({
		id: 'msg_sso_migration',
		title: 'Mandatory SSO migration by Jan 8',
		subject: 'Action required: move to Okta Verify by Jan 8',
		format: 'policy_update',
		status: 'approved',
		audienceId: A.allEmployees,
		channelPlan: ch(true, true, true),
		scheduledAt: '2026-12-22T16:00',
		recipientLocalTime: true,
		sender: org(L.vpOperations, { organizationName: 'Northstar IT' }),
		tags: ['security', 'it-policy'],
		ownerId: L.commsLead,
		approvals: [{ approverId: L.vpOperations, role: 'approver', status: 'approved', at: '2026-12-18T09:15' }],
		blocks: blocks('msg_sso_migration', [
			{ type: 'headline', text: 'Move to Okta Verify by Jan 8', size: 'md' },
			{ type: 'callout', tone: 'warning', title: 'Action required', text: 'SMS codes stop working on **Jan 8**. It takes about 3 minutes to switch.' },
			{ type: 'button', label: 'Start the 3-minute setup', url: 'https://intranet.northstarlabs.com/it/okta-verify', tracked: true, style: 'primary' },
			{ type: 'acknowledge', prompt: 'Confirm once you’ve switched', label: 'Done' }
		])
	}),
	msg({
		id: 'msg_ceo_year_end',
		title: 'Year-end message from Maya',
		subject: 'Thank you for 2026',
		format: 'ceo_note',
		status: 'scheduled',
		audienceId: A.allEmployees,
		channelPlan: ch(true, true, true),
		scheduledAt: '2026-12-23T10:00',
		recipientLocalTime: true,
		sender: leader(L.ceo, L.chiefOfStaff),
		tags: ['leadership'],
		ownerId: L.commsLead,
		approvals: [
			{ approverId: L.chiefOfStaff, role: 'approver', status: 'approved', at: '2026-12-17T16:00' },
			{ approverId: L.ceo, role: 'sender', status: 'approved', at: '2026-12-18T08:12' }
		],
		blocks: blocks('msg_ceo_year_end', [
			{ type: 'headline', text: 'Thank you for 2026', size: 'lg' },
			{ type: 'richtext', text: '{{first_name}}, this year we doubled our customer base and welcomed 140 new colleagues. None of that happens without you.' },
			{ type: 'quote', text: 'Rest well. Come back curious.', attribution: 'Maya Lin, CEO' },
			{ type: 'rating', question: 'How are you feeling heading into the break?', lowLabel: 'Running on empty', highLabel: 'Energised' }
		])
	}),
	msg({
		id: 'msg_gift_redemption',
		title: 'Holiday gift card redemption',
		subject: 'Your holiday gift is here 🎁',
		format: 'announcement',
		status: 'draft',
		audienceId: A.allEmployees,
		channelPlan: ch(true, true, true),
		scheduledAt: '2026-12-25T09:00',
		sender: org(null, { organizationName: 'Northstar People Team' }),
		tags: ['holidays', 'benefits'],
		ownerId: L.commsManager,
		blocks: blocks('msg_gift_redemption', [
			{ type: 'headline', text: 'A small thank-you from all of us', size: 'md' },
			{ type: 'richtext', text: 'Choose a gift card or donate to a charity of your choice.' },
			{ type: 'button', label: 'Redeem your gift', url: 'https://giftly-rewards.io/northstar', tracked: true, style: 'primary' }
		])
	}),
	msg({
		id: 'msg_payroll_holiday',
		title: 'Holiday payroll timing (EMEA & APAC)',
		subject: 'December payroll timing over the holidays',
		format: 'policy_update',
		status: 'approved',
		audienceId: A.emeaApac,
		channelPlan: ch(false, true, true),
		scheduledAt: '2026-12-26T08:00',
		sender: org(L.cfo, { organizationName: 'Northstar Finance' }),
		tags: ['operations'],
		ownerId: L.commsManager,
		approvals: [{ approverId: L.cfo, role: 'approver', status: 'approved', at: '2026-12-16T14:00' }],
		blocks: blocks('msg_payroll_holiday', [
			{ type: 'headline', text: 'December pay lands early', size: 'md' },
			{ type: 'richtext', text: 'Because of bank holidays, December salaries will be paid on **Dec 23** in the UK, Ireland, Germany, Australia and Singapore.' }
		])
	}),
	msg({
		id: 'msg_new_hire_welcome',
		title: 'Welcome, January cohort',
		subject: 'Welcome to Northstar — your first-week guide',
		format: 'announcement',
		status: 'scheduled',
		audienceId: A.newHires,
		channelPlan: ch(true, true, true),
		scheduledAt: '2027-01-04T09:30',
		recipientLocalTime: true,
		sender: org(null),
		tags: ['onboarding'],
		ownerId: L.commsManager,
		blocks: blocks('msg_new_hire_welcome', [
			{ type: 'headline', text: 'Welcome to Northstar, {{first_name}}', size: 'lg' },
			{ type: 'richtext', text: 'Here’s everything you need for your first weeks — your buddy, key rituals and where to ask questions.' },
			{ type: 'button', label: 'Open the onboarding hub', url: 'https://intranet.northstarlabs.com/onboarding', tracked: true, style: 'primary' }
		])
	}),
	msg({
		id: 'msg_contractor_access',
		title: 'Contractor & intern access review',
		subject: 'Confirm your system access for Q1',
		format: 'policy_update',
		status: 'draft',
		audienceId: A.contractorsInterns,
		channelPlan: ch(true, false, true),
		scheduledAt: '2027-01-05T10:00',
		sender: org(null, { organizationName: 'Northstar IT' }),
		tags: ['security', 'it-policy'],
		ownerId: L.commsManager,
		blocks: blocks('msg_contractor_access', [
			{ type: 'headline', text: 'Q1 access review', size: 'md' },
			{ type: 'richtext', text: 'Please confirm which systems you still need. Unconfirmed access is removed on Jan 15.' },
			{ type: 'poll', question: 'Do you still need VPN access?', options: ['Yes', 'No', 'Not sure'], anonymous: false }
		])
	}),
	msg({
		id: 'msg_benefits_changes',
		title: '2027 benefits: what’s changing',
		subject: 'Your 2027 benefits: 4 changes to know',
		format: 'announcement',
		status: 'approved',
		audienceId: A.allEmployees,
		channelPlan: ch(true, true, true),
		scheduledAt: '2027-01-06T10:00',
		recipientLocalTime: true,
		sender: org(L.cpo, { organizationName: 'Northstar People Team' }),
		tags: ['benefits'],
		ownerId: L.commsLead,
		approvals: [{ approverId: L.cpo, role: 'approver', status: 'approved', at: '2026-12-18T10:00' }],
		blocks: blocks('msg_benefits_changes', [
			{ type: 'headline', text: 'Four benefits changes for 2027', size: 'md' },
			{ type: 'richtext', text: 'Higher wellness stipend, new mental-health provider, expanded parental leave and a simpler 401(k) match.' },
			{ type: 'link', label: '2027 benefits guide', url: 'https://intranet.northstarlabs.com/benefits/2027', tracked: true }
		])
	}),
	msg({
		id: 'msg_benefits_confirm',
		title: 'Confirm your 2027 elections',
		subject: 'Your 2027 benefits confirmation statement is ready',
		format: 'reminder',
		status: 'in_review',
		audienceId: A.allEmployees,
		channelPlan: ch(false, false, true),
		scheduledAt: '2027-01-06T14:00',
		sender: org(null, { organizationName: 'Northstar People Team', replyRouting: 'no_reply' }),
		tags: ['benefits'],
		ownerId: L.commsManager,
		approvals: [{ approverId: L.cpo, role: 'verifier', status: 'pending', at: null }],
		blocks: blocks('msg_benefits_confirm', [
			{ type: 'headline', text: 'Check your confirmation statement', size: 'md' },
			{ type: 'richtext', text: 'Our new benefits administrator has published your 2027 confirmation statement.' },
			{ type: 'button', label: 'View statement', url: 'https://benefits.alight-portal.com/northstar', tracked: true, style: 'primary' }
		])
	}),
	msg({
		id: 'msg_all_hands_agenda',
		title: 'Q4 All-Hands: agenda & questions',
		subject: 'Q4 All-Hands is Thursday — submit your questions',
		format: 'event_invite',
		status: 'approved',
		audienceId: A.allEmployees,
		channelPlan: ch(true, true, true),
		scheduledAt: '2027-01-05T11:00',
		sender: org(L.chiefOfStaff),
		tags: ['all-hands'],
		ownerId: L.commsLead,
		approvals: [{ approverId: L.chiefOfStaff, role: 'approver', status: 'approved', at: '2026-12-18T15:30' }],
		blocks: blocks('msg_all_hands_agenda', [
			{ type: 'headline', text: 'Q4 All-Hands · Thu Jan 7', size: 'md' },
			{ type: 'rsvp', eventTitle: 'Q4 All-Hands', eventDate: '2027-01-07T16:00', eventLocation: 'NYC HQ + livestream' },
			{ type: 'link', label: 'Submit a question (anonymous)', url: 'https://intranet.northstarlabs.com/all-hands/questions', tracked: false }
		])
	}),
	msg({
		id: 'msg_leadership_offsite',
		title: 'Leadership briefing: 2027 planning offsite',
		subject: 'Pre-read: 2027 planning offsite',
		format: 'regular_update',
		status: 'approved',
		audienceId: A.leadership,
		channelPlan: ch(false, true, true),
		scheduledAt: '2027-01-08T08:30',
		sender: leader(L.chiefOfStaff, L.ceo, { replyRouting: 'assistant' }),
		tags: ['leadership'],
		ownerId: L.commsLead,
		approvals: [
			{ approverId: L.ceo, role: 'approver', status: 'approved', at: '2026-12-19T09:00' },
			{ approverId: L.chiefOfStaff, role: 'sender', status: 'approved', at: '2026-12-19T09:30' }
		],
		blocks: blocks('msg_leadership_offsite', [
			{ type: 'headline', text: '2027 planning offsite pre-read', size: 'md' },
			{ type: 'richtext', text: 'Please read the attached narrative before Jan 12. Confidential — do not forward.' },
			{ type: 'button', label: 'Open pre-read', url: 'https://docs.google.com/document/d/northstar-2027-plan', tracked: false, style: 'default' },
			{ type: 'acknowledge', prompt: 'Confirm you’ve read the pre-read', label: 'Read' }
		])
	}),
	msg({
		id: 'msg_cs_restructure',
		title: 'Customer Success team changes',
		subject: 'Changes to how Customer Success is organised',
		format: 'ceo_note',
		status: 'draft',
		audienceId: A.salesCsField,
		channelPlan: ch(true, true, true),
		scheduledAt: '2027-01-11T09:00',
		sender: leader(L.vpCustomer, null, { replyRouting: 'leader' }),
		tags: ['layoffs', 'leadership'],
		ownerId: L.commsLead,
		notes: 'Draft held by Legal. Do not move without James + Priya.',
		blocks: blocks('msg_cs_restructure', [
			{ type: 'headline', text: 'Changes in Customer Success', size: 'md' },
			{ type: 'richtext', text: 'Content in progress with Legal and People. Placeholder copy only.' }
		])
	}),
	msg({
		id: 'msg_helix_acquisition',
		title: 'Welcoming Helix Analytics',
		subject: 'Northstar has agreed to acquire Helix Analytics',
		format: 'ceo_note',
		status: 'draft',
		audienceId: A.allEmployees,
		channelPlan: ch(true, true, true),
		scheduledAt: '2027-01-12T08:00',
		recipientLocalTime: true,
		sender: leader(L.ceo, null),
		tags: ['M&A', 'leadership'],
		ownerId: L.commsLead,
		notes: 'Embargoed until the deal is signed. Pre-brief Leadership & VPs the day before.',
		blocks: blocks('msg_helix_acquisition', [
			{ type: 'headline', text: 'Helix Analytics is joining Northstar', size: 'lg' },
			{ type: 'richtext', text: 'Today we signed an agreement to acquire Helix Analytics. Here’s what it means for you.' },
			{ type: 'link', label: 'Read the FAQ', url: 'https://intranet.northstarlabs.com/helix-faq', tracked: true }
		])
	}),
	msg({
		id: 'msg_q4_results',
		title: 'Q4 financial results — internal summary',
		subject: 'Q4 results: the numbers and what they mean',
		format: 'announcement',
		status: 'in_review',
		audienceId: A.allEmployees,
		channelPlan: ch(true, true, true),
		scheduledAt: '2027-01-13T16:30',
		sender: org(L.cfo, { organizationName: 'Northstar Finance', replyRouting: 'no_reply' }),
		tags: ['financial results'],
		ownerId: L.commsLead,
		approvals: [
			{ approverId: L.cfo, role: 'approver', status: 'approved', at: '2026-12-19T13:00' },
			{ approverId: L.generalCounsel, role: 'second_confirmer', status: 'pending', at: null }
		],
		notes: 'Must not send before the earnings call ends (4:15pm ET).',
		blocks: blocks('msg_q4_results', [
			{ type: 'headline', text: 'Q4 2026 results', size: 'lg' },
			{ type: 'richtext', text: 'Revenue and margin details will be finalised after the earnings call.' },
			{ type: 'callout', tone: 'info', text: 'Please don’t share these numbers externally until the press release is public.' }
		])
	}),
	msg({
		id: 'msg_sko_logistics',
		title: 'Sales Kickoff 2027 — travel & logistics',
		subject: 'SKO 2027: book your travel by Jan 8',
		format: 'event_invite',
		status: 'scheduled',
		audienceId: A.salesCsField,
		channelPlan: ch(true, true, true),
		scheduledAt: '2027-01-06T09:00',
		sender: leader(L.vpSales, L.cpo),
		tags: ['sales', 'events'],
		ownerId: L.commsManager,
		approvals: [
			{ approverId: L.cpo, role: 'approver', status: 'approved', at: '2026-12-15T09:00' },
			{ approverId: L.vpSales, role: 'sender', status: 'approved', at: '2026-12-15T18:10' }
		],
		blocks: blocks('msg_sko_logistics', [
			{ type: 'headline', text: 'SKO 2027 · Austin · Jan 14–15', size: 'md' },
			{ type: 'rsvp', eventTitle: 'Sales Kickoff 2027', eventDate: '2027-01-14T09:00', eventLocation: 'Fairmont Austin' },
			{ type: 'button', label: 'Book travel in Navan', url: 'https://app.navan.com/northstar/sko', tracked: true, style: 'primary' }
		])
	})
];

// ── Company moments ─────────────────────────────────────────────────────────

const ALL_COUNTRIES = ['United States', 'Canada', 'United Kingdom', 'Ireland', 'Germany', 'Australia', 'Singapore'];

export const seedMoments: CompanyMoment[] = [
	{ id: 'mom_open_enrollment', title: 'Open Enrollment window', kind: 'benefits', date: '2026-12-01', endDate: '2026-12-18', countries: [], description: '2027 benefits elections in Workday.', ownerId: L.cpo },
	{ id: 'mom_v42_launch', title: 'v4.2 Product Launch', kind: 'launch', date: '2026-12-22', endDate: null, time: '10:00', countries: [], description: 'GA release + customer announcement at 10am ET.', ownerId: L.vpProduct },
	{ id: 'mom_review_deadline', title: 'Year-end reviews due', kind: 'deadline', date: '2026-12-23', endDate: null, countries: [], description: 'Manager review submissions close at 11:59pm local.', ownerId: L.cpo },
	{ id: 'mom_winter_break', title: 'Winter break · comms freeze', kind: 'quiet_period', date: '2026-12-24', endDate: '2027-01-01', countries: [], description: 'Offices closed. Non-essential comms on hold; incident and payroll notices only.', ownerId: L.commsLead },
	{ id: 'mom_christmas_eve', title: 'Christmas Eve (half day)', kind: 'holiday', date: '2026-12-24', endDate: null, countries: ['United States', 'Canada', 'Germany', 'Australia'], description: 'Offices close at 1pm local.', ownerId: null },
	{ id: 'mom_christmas', title: 'Christmas Day', kind: 'holiday', date: '2026-12-25', endDate: null, countries: ALL_COUNTRIES, description: 'Public holiday in US, UK, IE, DE, CA, AU and SG.', ownerId: null },
	{ id: 'mom_boxing_day', title: 'Boxing Day / St. Stephen’s Day', kind: 'holiday', date: '2026-12-26', endDate: null, countries: ['United Kingdom', 'Ireland', 'Germany', 'Canada', 'Australia'], description: 'Falls on a Saturday; UK & AU observe Monday Dec 28.', ownerId: null },
	{ id: 'mom_boxing_observed', title: 'Boxing Day (observed)', kind: 'holiday', date: '2026-12-28', endDate: null, countries: ['United Kingdom', 'Australia', 'Canada'], description: 'Substitute bank holiday.', ownerId: null },
	{ id: 'mom_new_year', title: 'New Year’s Day', kind: 'holiday', date: '2027-01-01', endDate: null, countries: ALL_COUNTRIES, description: 'Global public holiday.', ownerId: null },
	{ id: 'mom_earnings_quiet', title: 'Q4 earnings quiet period', kind: 'quiet_period', date: '2027-01-04', endDate: '2027-01-13', countries: [], description: 'No financial commentary outside approved channels until results are public.', ownerId: L.cfo, appliesToTags: ['financial results', 'M&A'] },
	{ id: 'mom_all_hands', title: 'Q4 All-Hands', kind: 'all_hands', date: '2027-01-07', endDate: null, time: '16:00', countries: [], description: 'NYC HQ + livestream. Hosted by Maya Lin.', ownerId: L.chiefOfStaff },
	{ id: 'mom_hackathon', title: 'Engineering Hackathon', kind: 'event', date: '2027-01-11', endDate: '2027-01-12', countries: [], description: 'Two-day Hack Week across all engineering hubs.', ownerId: L.vpEngineering },
	{ id: 'mom_q4_results', title: 'Q4 Financial Results', kind: 'earnings', date: '2027-01-13', endDate: null, time: '16:15', countries: [], description: 'Earnings call 3:30–4:15pm ET. Internal note may follow.', ownerId: L.cfo },
	{ id: 'mom_sko', title: 'Sales Kickoff 2027', kind: 'event', date: '2027-01-14', endDate: '2027-01-15', countries: [], description: 'Austin. All Sales & CS field staff.', ownerId: L.vpSales }
];

// ── Placeholders / holds ────────────────────────────────────────────────────

export const seedPlaceholders: PlaceholderItem[] = [
	{ id: 'ph_ceo_update', title: 'CEO update — content TBD', slotAt: '2027-01-14T10:00', ownerId: L.commsLead, neededBy: '2027-01-11', audienceId: A.allEmployees, channels: ['slack', 'teams', 'email'], notes: 'Post-results reflection from Maya. Hold the slot.', tags: ['leadership'] },
	{ id: 'ph_helix_faq', title: 'Helix integration FAQ', slotAt: '2027-01-12T13:00', ownerId: L.commsManager, neededBy: '2027-01-08', audienceId: A.allEmployees, channels: ['slack', 'teams', 'email'], notes: 'Pending deal signing. Legal must review.', tags: ['M&A'] },
	{ id: 'ph_hackathon_winners', title: 'Hackathon winners announcement', slotAt: '2027-01-13T11:00', ownerId: L.commsManager, neededBy: '2027-01-12', audienceId: A.allEngineering, channels: ['slack'], notes: 'Judges announce at demo day.', tags: ['hackathon', 'engineering'] },
	{ id: 'ph_q1_okrs', title: 'Q1 OKR kickoff note', slotAt: '2027-01-15T09:30', ownerId: L.vpProduct, neededBy: '2027-01-13', audienceId: null, channels: ['slack', 'email'], notes: 'Elena to draft; audience TBD (Product & Eng or All).', tags: [] }
];
