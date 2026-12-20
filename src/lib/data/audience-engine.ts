/**
 * Pure audience evaluation engine.
 *
 * Rules are evaluated with three-valued (Kleene) logic so that people whose HRIS
 * record is missing a referenced field are surfaced explicitly instead of being
 * silently dropped:  true | false | unknown.
 */
import type {
	Audience,
	AudienceNode,
	AudienceResult,
	AudienceRule,
	AudienceRuleGroup,
	ChannelBreakdown,
	Employee,
	MissingDataPerson,
	RuleField,
	RuleOperator,
	Suppression
} from '$lib/types';
import { TODAY } from './clock';
import { diffDays } from './dates';
import { descendantsOf, getEmployee, isNonEmployee, managerIds, regionOf } from './employees';

// ── Field metadata (shared with the rule builder UI) ───────────────────────

export type FieldType = 'enum' | 'text' | 'number' | 'date' | 'boolean' | 'person';

export interface FieldMeta {
	label: string;
	type: FieldType;
	operators: RuleOperator[];
	/** Field can be missing in HRIS. */
	nullable?: boolean;
	unit?: string;
}

const ENUM_OPS: RuleOperator[] = ['is', 'is_not', 'in', 'not_in'];

export const RULE_FIELDS: Record<RuleField, FieldMeta> = {
	department: { label: 'Department', type: 'enum', operators: ENUM_OPS },
	team: { label: 'Team', type: 'enum', operators: ENUM_OPS },
	location: { label: 'Location', type: 'enum', operators: [...ENUM_OPS, 'contains', 'is_empty', 'is_not_empty'], nullable: true },
	region: { label: 'Region', type: 'enum', operators: ENUM_OPS, nullable: true },
	country: { label: 'Country', type: 'enum', operators: ENUM_OPS },
	level: { label: 'Level', type: 'enum', operators: ENUM_OPS },
	jobFamily: { label: 'Job family', type: 'enum', operators: ENUM_OPS },
	title: { label: 'Job title', type: 'text', operators: ['contains', 'is', 'is_not'] },
	employmentType: { label: 'Employment type', type: 'enum', operators: ENUM_OPS },
	workArrangement: { label: 'Work arrangement', type: 'enum', operators: ENUM_OPS },
	tenureMonths: { label: 'Tenure', type: 'number', operators: ['gte', 'lte'], unit: 'months' },
	hireDate: { label: 'Hire date', type: 'date', operators: ['within_days', 'before', 'after'] },
	isManager: { label: 'Is a people manager', type: 'boolean', operators: ['is_true', 'is_false'] },
	under_manager: { label: 'Reports into', type: 'person', operators: ['is'] },
	suppression: { label: 'HR status', type: 'enum', operators: ENUM_OPS }
};

export const OPERATOR_LABELS: Record<RuleOperator, string> = {
	is: 'is',
	is_not: 'is not',
	in: 'is any of',
	not_in: 'is none of',
	contains: 'contains',
	gte: 'at least',
	lte: 'at most',
	before: 'before',
	after: 'after',
	within_days: 'within last (days)',
	is_true: 'is true',
	is_false: 'is false',
	is_empty: 'is missing',
	is_not_empty: 'is present'
};

export const SUPPRESSION_LABELS: Record<Exclude<Suppression, 'none'>, string> = {
	leave_of_absence: 'Leave of absence',
	notice_period: 'Notice period',
	legal_hold: 'Legal hold'
};

// ── Three-valued rule evaluation ────────────────────────────────────────────

type Tri = true | false | null; // null = unknown (missing data)

function fieldValue(e: Employee, field: RuleField): string | number | boolean | null {
	switch (field) {
		case 'region':
			return regionOf(e);
		case 'isManager':
			return managerIds.has(e.id);
		case 'under_manager':
			return null; // handled specially
		default:
			return e[field] as string | number | null;
	}
}

const asArray = (v: unknown): string[] =>
	Array.isArray(v) ? (v as string[]) : v === null || v === undefined ? [] : [String(v)];

/** Cache descendant sets per evaluation pass. */
type Ctx = { descendants: Map<string, Set<string>>; missing: Set<RuleField> };

function evalRule(e: Employee, rule: AudienceRule, ctx: Ctx): Tri {
	const { field, operator, value } = rule;

	if (field === 'under_manager') {
		const mgr = String(value ?? '');
		if (!mgr) return false;
		let set = ctx.descendants.get(mgr);
		if (!set) {
			set = descendantsOf(mgr);
			ctx.descendants.set(mgr, set);
		}
		return set.has(e.id);
	}

	const v = fieldValue(e, field);

	if (operator === 'is_empty') return v === null || v === '';
	if (operator === 'is_not_empty') return !(v === null || v === '');
	if (v === null) {
		ctx.missing.add(field === 'region' ? 'location' : field);
		return null;
	}

	switch (operator) {
		case 'is':
			return String(v) === String(value);
		case 'is_not':
			return String(v) !== String(value);
		case 'in':
			return asArray(value).includes(String(v));
		case 'not_in':
			return !asArray(value).includes(String(v));
		case 'contains':
			return String(v).toLowerCase().includes(String(value ?? '').toLowerCase());
		case 'gte':
			return Number(v) >= Number(value);
		case 'lte':
			return Number(v) <= Number(value);
		case 'before':
			return String(v) < String(value);
		case 'after':
			return String(v) > String(value);
		case 'within_days':
			return diffDays(String(v), TODAY) <= Number(value);
		case 'is_true':
			return v === true;
		case 'is_false':
			return v === false;
		default:
			return false;
	}
}

function evalNode(e: Employee, node: AudienceNode, ctx: Ctx): Tri {
	if (node.kind === 'rule') return evalRule(e, node, ctx);
	return evalGroup(e, node, ctx);
}

export function evalGroup(e: Employee, group: AudienceRuleGroup, ctx: Ctx): Tri {
	let result: Tri;
	if (group.children.length === 0) {
		result = true;
	} else if (group.combinator === 'AND') {
		result = true;
		for (const c of group.children) {
			const r = evalNode(e, c, ctx);
			if (r === false) {
				result = false;
				break;
			}
			if (r === null) result = null;
		}
	} else {
		result = false;
		for (const c of group.children) {
			const r = evalNode(e, c, ctx);
			if (r === true) {
				result = true;
				break;
			}
			if (r === null) result = null;
		}
	}
	if (group.negate && result !== null) result = !result;
	return result;
}

/** Fields referenced anywhere in a rule tree. */
export function referencedFields(node: AudienceNode, out = new Set<RuleField>()): Set<RuleField> {
	if (node.kind === 'rule') out.add(node.field);
	else node.children.forEach((c) => referencedFields(c, out));
	return out;
}

/** Human-readable explanation of why someone matches a rule tree. */
export function explainMatch(e: Employee, group: AudienceRuleGroup): string[] {
	const reasons: string[] = [];
	const walk = (node: AudienceNode) => {
		if (node.kind === 'group') {
			if (node.negate) return; // NOT groups explain by absence
			node.children.forEach(walk);
			return;
		}
		const ctx: Ctx = { descendants: new Map(), missing: new Set() };
		if (evalRule(e, node, ctx) === true) reasons.push(describeRule(node));
	};
	walk(group);
	return reasons;
}

export function describeRule(rule: AudienceRule): string {
	const meta = RULE_FIELDS[rule.field];
	if (rule.field === 'under_manager') {
		const m = getEmployee(String(rule.value));
		return `Reports into ${m?.name ?? 'unknown'}`;
	}
	if (rule.operator === 'is_true' || rule.operator === 'is_false') {
		return `${meta.label} ${OPERATOR_LABELS[rule.operator]}`;
	}
	if (rule.operator === 'is_empty' || rule.operator === 'is_not_empty') {
		return `${meta.label} ${OPERATOR_LABELS[rule.operator]}`;
	}
	const val = Array.isArray(rule.value) ? rule.value.join(', ') : String(rule.value);
	const unit = meta.unit ? ` ${meta.unit}` : '';
	return `${meta.label} ${OPERATOR_LABELS[rule.operator]} ${val}${unit}`;
}

// ── Audience evaluation ─────────────────────────────────────────────────────

export interface EvalEnv {
	employees: Employee[];
	audiences: Map<string, Audience>;
}

interface Membership {
	matched: Set<string>;
	missing: Map<string, Set<RuleField>>;
	nonEmployeesExcluded: number;
}

function membersOfRules(
	rules: AudienceRuleGroup,
	env: EvalEnv,
	opts: { includeNonEmployees: boolean; includeMissingData: boolean }
): Membership {
	const matched = new Set<string>();
	const missing = new Map<string, Set<RuleField>>();
	let nonEmployeesExcluded = 0;
	const descendants = new Map<string, Set<string>>();

	for (const e of env.employees) {
		const ctx: Ctx = { descendants, missing: new Set() };
		const r = evalGroup(e, rules, ctx);
		if (r === false) continue;
		if (!opts.includeNonEmployees && isNonEmployee(e)) {
			nonEmployeesExcluded++;
			continue;
		}
		if (r === null) {
			missing.set(e.id, ctx.missing);
			if (!opts.includeMissingData) continue;
		}
		matched.add(e.id);
	}
	return { matched, missing, nonEmployeesExcluded };
}

function membership(audience: Audience, env: EvalEnv, seen: Set<string>): Membership {
	if (seen.has(audience.id)) return { matched: new Set(), missing: new Map(), nonEmployeesExcluded: 0 };
	seen.add(audience.id);
	const opts = {
		includeNonEmployees: audience.includeNonEmployees,
		includeMissingData: audience.includeMissingData
	};

	if (audience.kind === 'static') {
		const byId = new Set(env.employees.map((e) => e.id));
		let nonEmployeesExcluded = 0;
		const matched = new Set(
			audience.staticMemberIds.filter((id) => {
				if (!byId.has(id)) return false;
				const e = getEmployee(id);
				if (e && !opts.includeNonEmployees && isNonEmployee(e)) {
					nonEmployeesExcluded++;
					return false;
				}
				return true;
			})
		);
		return { matched, missing: new Map(), nonEmployeesExcluded };
	}

	if (audience.kind === 'combined' && audience.combination) {
		const base = env.audiences.get(audience.combination.baseAudienceId);
		const acc: Membership = base
			? membership(base, env, new Set(seen))
			: { matched: new Set(), missing: new Map(), nonEmployeesExcluded: 0 };
		const matched = new Set(acc.matched);
		const missing = new Map(acc.missing);
		for (const step of audience.combination.steps) {
			let other: Membership;
			if (step.source.type === 'audience') {
				const a = env.audiences.get(step.source.audienceId);
				if (!a) continue;
				other = membership(a, env, new Set(seen));
			} else {
				// Inline rule sources always consider everyone so exclusions are complete.
				other = membersOfRules(step.source.rules, env, {
					includeNonEmployees: true,
					includeMissingData: false
				});
			}
			if (step.op === 'union') {
				other.matched.forEach((id) => matched.add(id));
				other.missing.forEach((f, id) => missing.set(id, f));
			} else if (step.op === 'intersect') {
				for (const id of [...matched]) if (!other.matched.has(id)) matched.delete(id);
			} else {
				other.matched.forEach((id) => matched.delete(id));
			}
		}
		return { matched, missing, nonEmployeesExcluded: acc.nonEmployeesExcluded };
	}

	if (audience.rules) return membersOfRules(audience.rules, env, opts);
	return { matched: new Set(), missing: new Map(), nonEmployeesExcluded: 0 };
}

export function channelBreakdown(people: Employee[]): ChannelBreakdown {
	const out: ChannelBreakdown = {
		slack: { reachable: 0, unreachable: [] },
		teams: { reachable: 0, mobileOnly: 0, unreachable: [] },
		email: { reachable: 0, unreachable: [] },
		anyChat: 0
	};
	for (const e of people) {
		const c = e.channels;
		if (c.slack.reachable) out.slack.reachable++;
		else out.slack.unreachable.push({ employeeId: e.id, reason: c.slack.reason ?? 'Unreachable' });
		if (c.teams.reachable) {
			out.teams.reachable++;
			if (c.teams.mobileOnly) out.teams.mobileOnly++;
		} else out.teams.unreachable.push({ employeeId: e.id, reason: c.teams.reason ?? 'Unreachable' });
		if (c.email.reachable) out.email.reachable++;
		else out.email.unreachable.push({ employeeId: e.id, reason: c.email.reason ?? 'Unreachable' });
		if (c.slack.reachable || c.teams.reachable) out.anyChat++;
	}
	return out;
}

/** Full evaluation: membership → missing data → global suppression → channel resolution. */
export function evaluateAudience(audience: Audience, env: EvalEnv): AudienceResult {
	const m = membership(audience, env, new Set());
	const byId = new Map(env.employees.map((e) => [e.id, e]));

	const suppressed: AudienceResult['suppressed'] = [];
	const suppressionCounts = { leave_of_absence: 0, notice_period: 0, legal_hold: 0 };
	const recipients: Employee[] = [];

	for (const id of m.matched) {
		const e = byId.get(id);
		if (!e) continue;
		if (e.suppression !== 'none') {
			suppressed.push({ employeeId: id, suppression: e.suppression });
			suppressionCounts[e.suppression]++;
		} else recipients.push(e);
	}

	const missingData: MissingDataPerson[] = [...m.missing].map(([employeeId, fields]) => ({
		employeeId,
		missingFields: [...fields]
	}));

	return {
		audienceId: audience.id,
		matchedIds: [...m.matched],
		recipientIds: recipients.map((e) => e.id),
		missingData,
		missingIncluded: audience.includeMissingData,
		suppressed,
		suppressionCounts,
		nonEmployeesExcluded: m.nonEmployeesExcluded,
		channels: channelBreakdown(recipients)
	};
}

// ── Builders (handy for seeds and the rule builder) ─────────────────────────

let uid = 0;
export const newId = (prefix: string) =>
	`${prefix}_${Date.now().toString(36)}${(uid++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function rule(field: RuleField, operator: RuleOperator, value: AudienceRule['value'], id?: string): AudienceRule {
	return { id: id ?? newId('r'), kind: 'rule', field, operator, value };
}

export function group(
	combinator: 'AND' | 'OR',
	children: AudienceNode[],
	opts: { negate?: boolean; id?: string } = {}
): AudienceRuleGroup {
	return { id: opts.id ?? newId('g'), kind: 'group', combinator, negate: opts.negate ?? false, children };
}

// ── Rule-builder helpers ────────────────────────────────────────────────────

/** How many people a single condition matches on its own (rule-builder hint). */
export function ruleMatchCount(r: AudienceRule, people: Employee[]): number {
	const ctx: Ctx = { descendants: new Map(), missing: new Set() };
	let n = 0;
	for (const e of people) if (evalRule(e, r, ctx) === true) n++;
	return n;
}
