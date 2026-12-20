/** Shared vocabulary & helpers for the Audiences workspace UI. */
import ListFilter from 'lucide-svelte/icons/list-filter';
import ListChecks from 'lucide-svelte/icons/list-checks';
import Combine from 'lucide-svelte/icons/combine';
import type { AudienceKind, AudienceRule, CombineOperation, RuleField, RuleOperator, RuleValue } from '$lib/types';
import { RULE_FIELDS, SUPPRESSION_LABELS } from '$lib/data/audience-engine';
import { TODAY } from '$lib/data/clock';
import { ATTRIBUTE_VALUES, descendantsOf, employees, LEADERS, managerIds } from '$lib/data/employees';

export const selectClass =
	'h-8 rounded-md border border-input bg-background px-2 pr-7 text-[13px] shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30';

export const KIND_META: Record<AudienceKind, { label: string; short: string; icon: typeof ListFilter; tone: string; description: string }> = {
	dynamic: {
		label: 'Dynamic segment',
		short: 'Dynamic',
		icon: ListFilter,
		tone: 'bg-indigo-50 text-indigo-700 border-indigo-200',
		description: 'Rules over HRIS attributes. Membership updates automatically as people join, move or leave.'
	},
	static: {
		label: 'Static list',
		short: 'Static',
		icon: ListChecks,
		tone: 'bg-zinc-100 text-zinc-700 border-zinc-200',
		description: 'A hand-picked list of named people. Only changes when you edit it.'
	},
	combined: {
		label: 'Combined audience',
		short: 'Combined',
		icon: Combine,
		tone: 'bg-teal-50 text-teal-700 border-teal-200',
		description: 'Add, intersect or remove other audiences — e.g. “US Managers except those on leave”.'
	}
};

export const OP_META: Record<CombineOperation, { label: string; verb: string; tone: string; dot: string }> = {
	union: { label: 'Add', verb: 'Union — add everyone in', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
	intersect: { label: 'Keep only in', verb: 'Intersect — keep only people also in', tone: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500' },
	exclude: { label: 'Remove', verb: 'Exclude — remove everyone in', tone: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500' }
};

/** Builder field order + friendlier labels than the engine defaults. */
export const FIELD_ORDER: { field: RuleField; label: string; group: string }[] = [
	{ field: 'location', label: 'Location', group: 'Place' },
	{ field: 'country', label: 'Country', group: 'Place' },
	{ field: 'region', label: 'Region', group: 'Place' },
	{ field: 'workArrangement', label: 'Work arrangement', group: 'Place' },
	{ field: 'department', label: 'Department', group: 'Organization' },
	{ field: 'team', label: 'Team', group: 'Organization' },
	{ field: 'under_manager', label: 'Manager hierarchy (everyone under…)', group: 'Organization' },
	{ field: 'isManager', label: 'Is a people manager', group: 'Organization' },
	{ field: 'level', label: 'Level', group: 'Role' },
	{ field: 'jobFamily', label: 'Job family', group: 'Role' },
	{ field: 'title', label: 'Job title', group: 'Role' },
	{ field: 'employmentType', label: 'Employment type', group: 'Employment' },
	{ field: 'tenureMonths', label: 'Tenure (months)', group: 'Employment' },
	{ field: 'hireDate', label: 'Hire date', group: 'Employment' },
	{ field: 'suppression', label: 'HR status', group: 'Employment' }
];

export const FIELD_LABEL = Object.fromEntries(FIELD_ORDER.map((f) => [f.field, f.label])) as Record<RuleField, string>;

export function enumOptions(field: RuleField): { value: string; label: string }[] {
	const vals = (ATTRIBUTE_VALUES as Record<string, readonly string[]>)[field] ?? [];
	return vals.map((v) => ({
		value: v,
		label: field === 'suppression' ? (v === 'none' ? 'Active (no suppression)' : SUPPRESSION_LABELS[v as keyof typeof SUPPRESSION_LABELS]) : v
	}));
}

export function isMulti(op: RuleOperator) {
	return op === 'in' || op === 'not_in';
}

/** Sensible default value when field/operator changes. */
export function defaultValue(field: RuleField, op: RuleOperator, prev?: RuleValue): RuleValue {
	const meta = RULE_FIELDS[field];
	if (op === 'is_empty' || op === 'is_not_empty') return null;
	if (op === 'is_true' || op === 'is_false') return true;
	if (meta.type === 'person') return typeof prev === 'string' && managerIds.has(prev) ? prev : LEADERS.vpEngineering;
	if (meta.type === 'number') return typeof prev === 'number' ? prev : 12;
	if (meta.type === 'date') return op === 'within_days' ? (typeof prev === 'number' ? prev : 90) : typeof prev === 'string' && /^\d{4}-/.test(prev) ? prev : TODAY;
	if (meta.type === 'text') return typeof prev === 'string' ? prev : '';
	const opts = enumOptions(field).map((o) => o.value);
	if (isMulti(op)) {
		if (Array.isArray(prev)) return prev.filter((v) => opts.includes(v));
		return typeof prev === 'string' && opts.includes(prev) ? [prev] : [];
	}
	if (Array.isArray(prev) && prev[0] && opts.includes(prev[0])) return prev[0];
	if (typeof prev === 'string' && opts.includes(prev)) return prev;
	return opts[0] ?? '';
}

export function setField(r: AudienceRule, field: RuleField) {
	r.field = field;
	r.operator = RULE_FIELDS[field].operators[0]!;
	r.value = defaultValue(field, r.operator);
}

export function setOperator(r: AudienceRule, op: RuleOperator) {
	const prev = r.value;
	r.operator = op;
	r.value = defaultValue(r.field, op, prev);
}

// ── Managers (for the hierarchy picker) ─────────────────────────────────────

const LEVEL_RANK: Record<string, number> = { Executive: 0, VP: 1, Director: 2, M2: 3, M1: 4 };

export const MANAGERS = employees
	.filter((e) => managerIds.has(e.id))
	.map((e) => ({ employee: e, orgSize: descendantsOf(e.id).size }))
	.sort((a, b) => (LEVEL_RANK[a.employee.level] ?? 9) - (LEVEL_RANK[b.employee.level] ?? 9) || b.orgSize - a.orgSize);

export const MANAGER_ORG_SIZE = new Map(MANAGERS.map((m) => [m.employee.id, m.orgSize]));
