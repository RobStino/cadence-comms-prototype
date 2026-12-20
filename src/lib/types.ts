// ─────────────────────────────────────────────────────────────────────────────
// Cadence — core domain types
// ─────────────────────────────────────────────────────────────────────────────

// ── People ──────────────────────────────────────────────────────────────────

export type EmploymentType = 'Full-time' | 'Part-time' | 'Contractor' | 'Intern';
export type WorkArrangement = 'Remote' | 'Hybrid' | 'On-site';
export type Suppression = 'none' | 'leave_of_absence' | 'notice_period' | 'legal_hold';
export type Region = 'AMER' | 'EMEA' | 'APAC';
export type Level =
	| 'IC1'
	| 'IC2'
	| 'IC3'
	| 'IC4'
	| 'IC5'
	| 'M1'
	| 'M2'
	| 'Director'
	| 'VP'
	| 'Executive';

export interface ChannelReachability {
	slack: { reachable: boolean; reason?: string };
	teams: { reachable: boolean; mobileOnly?: boolean; reason?: string };
	email: { reachable: boolean; reason?: string };
}

export interface Employee {
	id: string;
	name: string;
	firstName: string;
	email: string;
	title: string;
	department: string;
	team: string;
	level: Level;
	jobFamily: string;
	/** Work location from HRIS. `null` = missing in HRIS (drives the missing-data callout). */
	location: string | null;
	country: string;
	timezone: string;
	managerId: string | null;
	hireDate: string; // YYYY-MM-DD
	tenureMonths: number;
	employmentType: EmploymentType;
	workArrangement: WorkArrangement;
	suppression: Suppression;
	channels: ChannelReachability;
}

// ── Audiences ───────────────────────────────────────────────────────────────

export type RuleField =
	| 'department'
	| 'team'
	| 'location'
	| 'region'
	| 'country'
	| 'level'
	| 'jobFamily'
	| 'title'
	| 'employmentType'
	| 'workArrangement'
	| 'tenureMonths'
	| 'hireDate'
	| 'isManager'
	| 'under_manager'
	| 'suppression';

export type RuleOperator =
	| 'is'
	| 'is_not'
	| 'in'
	| 'not_in'
	| 'contains'
	| 'gte'
	| 'lte'
	| 'before'
	| 'after'
	| 'within_days'
	| 'is_true'
	| 'is_false'
	| 'is_empty'
	| 'is_not_empty';

export type RuleValue = string | number | boolean | string[] | null;

export interface AudienceRule {
	id: string;
	kind: 'rule';
	field: RuleField;
	operator: RuleOperator;
	value: RuleValue;
}

export type Combinator = 'AND' | 'OR';

export interface AudienceRuleGroup {
	id: string;
	kind: 'group';
	combinator: Combinator;
	/** NOT group — inverts the group's result. */
	negate: boolean;
	children: AudienceNode[];
}

export type AudienceNode = AudienceRule | AudienceRuleGroup;

export type CombineOperation = 'union' | 'intersect' | 'exclude';

export type CombineSource =
	| { type: 'audience'; audienceId: string }
	| { type: 'rules'; label: string; rules: AudienceRuleGroup };

export interface AudienceCombineStep {
	id: string;
	op: CombineOperation;
	source: CombineSource;
}

export interface AudienceCombination {
	baseAudienceId: string;
	steps: AudienceCombineStep[];
}

export type AudienceKind = 'dynamic' | 'static' | 'combined';

export interface Audience {
	id: string;
	name: string;
	description: string;
	kind: AudienceKind;
	/** Dynamic rule tree (kind = 'dynamic'). */
	rules: AudienceRuleGroup | null;
	/** Hand-picked members (kind = 'static'). */
	staticMemberIds: string[];
	/** Set operations on other audiences (kind = 'combined'). */
	combination: AudienceCombination | null;
	/** Include contractors & interns (non-employees). */
	includeNonEmployees: boolean;
	/** Include people whose HRIS data is missing a field referenced by the rules. */
	includeMissingData: boolean;
	/** Audience targets a sensitive group (raises confirmation tier). */
	sensitive: boolean;
	ownerId: string;
	approved: boolean;
	createdAt: string;
	updatedAt: string;
}

export interface MissingDataPerson {
	employeeId: string;
	missingFields: RuleField[];
}

export type ChannelKey = 'slack' | 'teams' | 'email';

export interface UnreachablePerson {
	employeeId: string;
	reason: string;
}

export interface ChannelBreakdown {
	slack: { reachable: number; unreachable: UnreachablePerson[] };
	teams: { reachable: number; mobileOnly: number; unreachable: UnreachablePerson[] };
	email: { reachable: number; unreachable: UnreachablePerson[] };
	/** Reachable on Slack OR Teams (chat). */
	anyChat: number;
}

export interface AudienceResult {
	audienceId: string;
	/** People who match the definition (before global suppression). */
	matchedIds: string[];
	/** Final recipients (matched − suppressed). */
	recipientIds: string[];
	/** People who could not be evaluated because of missing HRIS fields. */
	missingData: MissingDataPerson[];
	/** Missing-data people actually included (when includeMissingData is on). */
	missingIncluded: boolean;
	/** Matched people removed by global suppression rules. */
	suppressed: { employeeId: string; suppression: Exclude<Suppression, 'none'> }[];
	suppressionCounts: Record<Exclude<Suppression, 'none'>, number>;
	/** Contractors/interns filtered out by the non-employee toggle. */
	nonEmployeesExcluded: number;
	channels: ChannelBreakdown;
}

// ── Messages ────────────────────────────────────────────────────────────────

export type MessageStatus = 'draft' | 'in_review' | 'approved' | 'scheduled' | 'sent' | 'cancelled';

export type MessageFormat =
	| 'ceo_note'
	| 'announcement'
	| 'regular_update'
	| 'policy_update'
	| 'event_invite'
	| 'incident_notice'
	| 'survey_ask'
	| 'reminder';

/** CMP-8 segment variant: which recipients see a block. Undefined = everyone. */
export type BlockVariant = 'all' | 'managers' | 'non_managers';

interface BlockBase {
	id: string;
	variant?: BlockVariant;
}

export type MessageBlock =
	| (BlockBase & { type: 'headline'; text: string; size: 'lg' | 'md' })
	| (BlockBase & { type: 'richtext'; text: string })
	| (BlockBase & { type: 'image'; url: string; alt: string; caption?: string })
	| (BlockBase & {
			type: 'callout';
			tone: 'info' | 'warning' | 'success';
			title?: string;
			text: string;
	  })
	| (BlockBase & { type: 'quote'; text: string; attribution: string })
	| (BlockBase & {
			type: 'button';
			label: string;
			url: string;
			tracked: boolean;
			style: 'primary' | 'default';
	  })
	| (BlockBase & { type: 'link'; label: string; url: string; tracked: boolean })
	| (BlockBase & { type: 'divider' })
	| (BlockBase & { type: 'acknowledge'; prompt: string; label: string })
	| (BlockBase & { type: 'poll'; question: string; options: string[]; anonymous: boolean })
	| (BlockBase & { type: 'rating'; question: string; lowLabel: string; highLabel: string })
	| (BlockBase & {
			type: 'rsvp';
			eventTitle: string;
			eventDate: string;
			eventLocation: string;
	  });

export type BlockType = MessageBlock['type'];

export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** A block without its id (for seeds / factories). */
export type MessageBlockInput = DistributiveOmit<MessageBlock, 'id'>;

export type ReplyRouting = 'shared_mailbox' | 'assistant' | 'leader' | 'no_reply';

export interface SenderIdentity {
	type: 'organization' | 'leader_via_app';
	/** Org identity display name, e.g. "Northstar Comms". */
	organizationName: string;
	/** Leader employee id when type = 'leader_via_app'. */
	leaderId: string | null;
	preparedById: string;
	approvedById: string | null;
	replyRouting: ReplyRouting;
	replyAddress?: string;
	/** Auto-response sent to anyone who replies when routing = 'no_reply'. */
	autoResponse?: string;
}

export interface ChannelPlan {
	slack: boolean;
	teams: boolean;
	email: boolean;
	/** Email fallback for people unreachable on the chosen chat channels. */
	emailFallback: boolean;
	/** 'all' = deliver on every enabled channel; 'best' = one best channel per person. */
	strategy: 'all' | 'best';
}

export type ConfirmationTier = 1 | 2 | 3 | 4 | 5;

export interface ConfirmationTierReason {
	tier: ConfirmationTier;
	text: string;
}

export interface ConfirmationTierResult {
	tier: ConfirmationTier;
	label: string;
	requirement: string;
	reasons: ConfirmationTierReason[];
}

export interface Recurrence {
	frequency: 'weekly' | 'biweekly' | 'monthly';
	/** 0 = Sunday … 6 = Saturday (weekly/biweekly). */
	weekday: number;
	until: string | null; // YYYY-MM-DD
	skipDates: string[];
}

export interface ApprovalStep {
	approverId: string;
	role: 'approver' | 'verifier' | 'second_confirmer' | 'sender';
	status: 'pending' | 'approved' | 'changes_requested';
	at: string | null;
}

export interface MessageMetrics {
	delivered: number;
	opened: number;
	clicked: number;
	acknowledged: number;
}

export interface Message {
	id: string;
	title: string;
	/** Email subject / notification preview. */
	subject: string;
	format: MessageFormat;
	status: MessageStatus;
	blocks: MessageBlock[];
	audienceId: string;
	channelPlan: ChannelPlan;
	/** Naive local datetime in HQ time (America/New_York), e.g. "2026-12-22T09:00". */
	scheduledAt: string | null;
	/** Deliver at the same local wall-clock time in each recipient's timezone. */
	recipientLocalTime: boolean;
	sender: SenderIdentity;
	tags: string[];
	ownerId: string;
	recurrence: Recurrence | null;
	approvals: ApprovalStep[];
	metrics: MessageMetrics | null;
	createdAt: string;
	updatedAt: string;
	notes?: string;
}

// ── Calendar context ────────────────────────────────────────────────────────

export type MomentKind =
	| 'all_hands'
	| 'earnings'
	| 'launch'
	| 'benefits'
	| 'holiday'
	| 'event'
	| 'quiet_period'
	| 'deadline';

export interface CompanyMoment {
	id: string;
	title: string;
	kind: MomentKind;
	date: string; // YYYY-MM-DD
	endDate: string | null; // inclusive
	time?: string; // HH:mm (HQ)
	/** Countries affected (holidays). Empty = company-wide. */
	countries: string[];
	description: string;
	ownerId: string | null;
	/** Quiet periods: only warn for messages carrying one of these tags (empty = all). */
	appliesToTags?: string[];
}

export interface PlaceholderItem {
	id: string;
	title: string;
	/** Reserved slot (naive HQ local datetime). */
	slotAt: string;
	ownerId: string;
	neededBy: string; // YYYY-MM-DD
	audienceId: string | null;
	channels: ChannelKey[];
	notes: string;
	tags: string[];
}

export type WarningSeverity = 'info' | 'warning' | 'critical';

export interface ScheduleWarning {
	kind: 'weekend' | 'holiday' | 'quiet_period' | 'outside_hours' | 'past';
	severity: WarningSeverity;
	text: string;
	detail?: string;
}

export interface CollisionWarning {
	id: string;
	kind: 'fatigue_day' | 'fatigue_week' | 'topic_collision';
	severity: WarningSeverity;
	/** YYYY-MM-DD (day) or ISO week start (week). */
	date: string;
	messageIds: string[];
	peopleAffected: number;
	text: string;
}

/** A concrete message occurrence on the calendar (recurring series expand into many). */
export interface CalendarEntry {
	key: string;
	messageId: string;
	date: string; // YYYY-MM-DD
	time: string; // HH:mm
	datetime: string; // naive YYYY-MM-DDTHH:mm
	occurrence: number; // 0 for one-off
}
