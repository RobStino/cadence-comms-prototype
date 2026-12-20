/** Pre-built, approved audience library for Northstar Labs. */
import type { Audience } from '$lib/types';
import { group, rule } from './audience-engine';
import { LEADERS } from './employees';

const base = {
	staticMemberIds: [] as string[],
	combination: null,
	includeNonEmployees: false,
	includeMissingData: false,
	sensitive: false,
	approved: true
};

export const AUDIENCE_IDS = {
	allEmployees: 'aud_all_employees',
	allEngineering: 'aud_all_engineering',
	usManagers: 'aud_us_managers',
	emeaApac: 'aud_emea_apac',
	leadership: 'aud_leadership_vps',
	salesCsField: 'aud_sales_cs_field',
	newHires: 'aud_new_hires_90d',
	contractorsInterns: 'aud_contractors_interns',
	usManagersExclLeave: 'aud_us_managers_excl_leave'
} as const;

export const seedAudiences: Audience[] = [
	{
		...base,
		id: AUDIENCE_IDS.allEmployees,
		name: 'All Employees',
		description: 'Every active employee across all offices. Excludes contractors and interns.',
		kind: 'dynamic',
		rules: group('AND', []),
		ownerId: LEADERS.commsLead,
		createdAt: '2025-02-03',
		updatedAt: '2026-09-14'
	},
	{
		...base,
		id: AUDIENCE_IDS.allEngineering,
		name: 'All Engineering',
		description: 'Everyone reporting into David Okafor, VP Engineering — the full Engineering org.',
		kind: 'dynamic',
		rules: group('OR', [
			rule('under_manager', 'is', LEADERS.vpEngineering),
			rule('department', 'is', 'Engineering')
		]),
		ownerId: LEADERS.commsLead,
		createdAt: '2025-02-03',
		updatedAt: '2026-11-02'
	},
	{
		...base,
		id: AUDIENCE_IDS.usManagers,
		name: 'US Managers',
		description: 'People managers (anyone with direct reports) based in the United States.',
		kind: 'dynamic',
		rules: group('AND', [
			rule('country', 'is', 'United States'),
			rule('isManager', 'is_true', true)
		]),
		ownerId: LEADERS.cpo,
		createdAt: '2025-04-22',
		updatedAt: '2026-10-08'
	},
	{
		...base,
		id: AUDIENCE_IDS.emeaApac,
		name: 'EMEA & APAC Staff',
		description: 'Employees whose HRIS work location is in an EMEA or APAC office or remote region.',
		kind: 'dynamic',
		rules: group('AND', [rule('region', 'in', ['EMEA', 'APAC'])]),
		ownerId: LEADERS.commsManager,
		createdAt: '2025-06-10',
		updatedAt: '2026-12-01'
	},
	{
		...base,
		id: AUDIENCE_IDS.leadership,
		name: 'Leadership & VPs',
		description: 'Executives, VPs and Directors. Sensitive — used for pre-briefs ahead of company-wide news.',
		kind: 'dynamic',
		rules: group('AND', [rule('level', 'in', ['Executive', 'VP', 'Director'])]),
		sensitive: true,
		ownerId: LEADERS.chiefOfStaff,
		createdAt: '2025-03-01',
		updatedAt: '2026-08-19'
	},
	{
		...base,
		id: AUDIENCE_IDS.salesCsField,
		name: 'Sales & CS Field',
		description: 'Customer-facing Sales and Customer Success teams, excluding operations roles.',
		kind: 'dynamic',
		rules: group('AND', [
			rule('department', 'in', ['Sales', 'Customer Success']),
			group('OR', [rule('team', 'is', 'Revenue Operations'), rule('title', 'contains', 'Operations')], {
				negate: true
			})
		]),
		ownerId: LEADERS.vpSales,
		createdAt: '2025-05-15',
		updatedAt: '2026-11-20'
	},
	{
		...base,
		id: AUDIENCE_IDS.newHires,
		name: 'New Hires (<90 days)',
		description: 'Anyone hired in the last 90 days, including interns. Refreshes daily from Workday.',
		kind: 'dynamic',
		rules: group('AND', [rule('hireDate', 'within_days', 90)]),
		includeNonEmployees: true,
		ownerId: LEADERS.commsLead,
		createdAt: '2025-07-01',
		updatedAt: '2026-07-01'
	},
	{
		...base,
		id: AUDIENCE_IDS.contractorsInterns,
		name: 'Contractors & Interns',
		description: 'Non-employees only. Use for access, policy and tooling notices.',
		kind: 'dynamic',
		rules: group('AND', [rule('employmentType', 'in', ['Contractor', 'Intern'])]),
		includeNonEmployees: true,
		ownerId: LEADERS.vpOperations,
		createdAt: '2025-09-09',
		updatedAt: '2026-09-09'
	},
	{
		...base,
		id: AUDIENCE_IDS.usManagersExclLeave,
		name: 'US Managers excl. On Leave',
		description: 'US Managers, explicitly excluding anyone on a leave of absence (combined audience).',
		kind: 'combined',
		rules: null,
		combination: {
			baseAudienceId: AUDIENCE_IDS.usManagers,
			steps: [
				{
					id: 'step_excl_leave',
					op: 'exclude',
					source: {
						type: 'rules',
						label: 'People on leave of absence',
						rules: group('AND', [rule('suppression', 'is', 'leave_of_absence')])
					}
				}
			]
		},
		ownerId: LEADERS.cpo,
		createdAt: '2026-01-12',
		updatedAt: '2026-11-30'
	}
];
