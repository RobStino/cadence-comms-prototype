/**
 * Deterministic mock HRIS directory for Northstar Labs (~652 people).
 * Mirrors what a zero-copy Workday sync would expose: org hierarchy, locations,
 * employment attributes, global suppressions and per-channel reachability.
 */
import type { ChannelReachability, Employee, EmploymentType, Level, Region, WorkArrangement } from '$lib/types';
import { TODAY } from './clock';
import { addDays, diffDays } from './dates';
import { createRng } from './random';

export const TOTAL_HEADCOUNT = 652;

// ── Offices ─────────────────────────────────────────────────────────────────

interface Office {
	key: string;
	city: string;
	country: string;
	timezone: string;
}

export const OFFICES = {
	nyc: { key: 'nyc', city: 'New York, NY', country: 'United States', timezone: 'America/New_York' },
	sf: { key: 'sf', city: 'San Francisco, CA', country: 'United States', timezone: 'America/Los_Angeles' },
	aus: { key: 'aus', city: 'Austin, TX', country: 'United States', timezone: 'America/Chicago' },
	tor: { key: 'tor', city: 'Toronto, ON', country: 'Canada', timezone: 'America/Toronto' },
	lon: { key: 'lon', city: 'London, UK', country: 'United Kingdom', timezone: 'Europe/London' },
	dub: { key: 'dub', city: 'Dublin, IE', country: 'Ireland', timezone: 'Europe/Dublin' },
	ber: { key: 'ber', city: 'Berlin, DE', country: 'Germany', timezone: 'Europe/Berlin' },
	syd: { key: 'syd', city: 'Sydney, AU', country: 'Australia', timezone: 'Australia/Sydney' },
	sin: { key: 'sin', city: 'Singapore', country: 'Singapore', timezone: 'Asia/Singapore' }
} satisfies Record<string, Office>;

type OfficeKey = keyof typeof OFFICES;

export const REGION_BY_COUNTRY: Record<string, Region> = {
	'United States': 'AMER',
	Canada: 'AMER',
	'United Kingdom': 'EMEA',
	Ireland: 'EMEA',
	Germany: 'EMEA',
	Australia: 'APAC',
	Singapore: 'APAC'
};

const COUNTRY_SHORT: Record<string, string> = {
	'United States': 'US',
	Canada: 'CA',
	'United Kingdom': 'UK',
	Ireland: 'IE',
	Germany: 'DE',
	Australia: 'AU',
	Singapore: 'SG'
};

/** Region is derived from the HRIS work location — unknown when location is missing. */
export function regionOf(e: Employee): Region | null {
	return e.location === null ? null : (REGION_BY_COUNTRY[e.country] ?? null);
}

// ── Name pools ──────────────────────────────────────────────────────────────

const FIRST_NAMES = [
	'Aaron', 'Abigail', 'Adebayo', 'Aditi', 'Adrian', 'Ahmed', 'Aiko', 'Alejandro', 'Alex', 'Alice',
	'Amara', 'Amelia', 'Ana', 'Andre', 'Andrew', 'Anika', 'Anna', 'Arjun', 'Ava', 'Ben',
	'Bianca', 'Brandon', 'Bruno', 'Caleb', 'Camila', 'Carlos', 'Caroline', 'Chen', 'Chloe', 'Chris',
	'Daniela', 'Darius', 'Deepa', 'Diego', 'Dmitri', 'Elif', 'Elijah', 'Ella', 'Emeka', 'Emily',
	'Emma', 'Ethan', 'Fatima', 'Felix', 'Fiona', 'Gabriel', 'Grace', 'Hana', 'Harper', 'Hassan',
	'Hugo', 'Ibrahim', 'Imani', 'Isabel', 'Isaac', 'Ivan', 'Jack', 'Jade', 'Jamal', 'Javier',
	'Jin', 'Joanna', 'Jonah', 'Jordan', 'Julia', 'Kai', 'Kavya', 'Keisha', 'Kenji', 'Kofi',
	'Laila', 'Lars', 'Leah', 'Leo', 'Liam', 'Lina', 'Lucia', 'Luis', 'Maddie', 'Malik',
	'Mara', 'Mateo', 'Matthew', 'Mei', 'Mia', 'Miguel', 'Mohammed', 'Naomi', 'Nathan', 'Neha',
	'Nia', 'Nikhil', 'Nina', 'Noah', 'Nora', 'Olivia', 'Omar', 'Oscar', 'Paolo', 'Paula',
	'Rafael', 'Rahul', 'Rania', 'Rebecca', 'Riya', 'Rosa', 'Ryan', 'Saanvi', 'Samuel', 'Sana',
	'Santiago', 'Sara', 'Sebastian', 'Shreya', 'Simone', 'Sofia', 'Stefan', 'Sunita', 'Tariq', 'Tessa',
	'Theo', 'Thomas', 'Uma', 'Valentina', 'Victor', 'Wei', 'Will', 'Xavier', 'Yara', 'Yusuf',
	'Zara', 'Zoe', 'Owen', 'Ingrid', 'Femi', 'Lucas', 'Ruth', 'Tomás', 'Ayesha', 'Kwame'
];

const LAST_NAMES = [
	'Abara', 'Adeyemi', 'Ahmed', 'Alvarez', 'Andersen', 'Bailey', 'Banerjee', 'Becker', 'Bennett', 'Bianchi',
	'Brooks', 'Campbell', 'Castillo', 'Chandra', 'Chen', 'Choi', 'Cohen', 'Collins', 'Costa', 'Cruz',
	'Das', 'Delgado', 'Diallo', 'Dubois', 'Edwards', 'Eriksen', 'Evans', 'Fernandes', 'Fischer', 'Flores',
	'Foster', 'Garcia', 'Gill', 'Gomez', 'Gupta', 'Haddad', 'Hansen', 'Hayes', 'Hernandez', 'Hoffmann',
	'Hughes', 'Ibrahim', 'Ito', 'Iyer', 'Jansen', 'Johansson', 'Joshi', 'Kang', 'Kapoor', 'Kaur',
	'Khan', 'Kim', 'Kowalski', 'Kumar', 'Larsen', 'Lee', 'Lim', 'Lopez', 'Martin', 'Mehta',
	'Mendes', 'Meyer', 'Morales', 'Moreno', 'Murphy', 'Nakamura', 'Nguyen', 'Novak', 'Nwosu', "O'Brien",
	'Okonkwo', 'Olsen', 'Ortiz', 'Park', 'Patel', 'Pereira', 'Petrov', 'Price', 'Quinn', 'Ramos',
	'Rao', 'Reddy', 'Reyes', 'Richter', 'Rivera', 'Romero', 'Rossi', 'Saito', 'Santos', 'Schmidt',
	'Shah', 'Silva', 'Singh', 'Sullivan', 'Suzuki', 'Tan', 'Taylor', 'Thompson', 'Torres', 'Tran',
	'Turner', 'Vargas', 'Vasquez', 'Wagner', 'Walsh', 'Wang', 'Watanabe', 'Weber', 'Wong', 'Wright',
	'Wu', 'Yamamoto', 'Yang', 'Yilmaz', 'Young', 'Zhang', 'Zimmerman', 'Mensah', 'Byrne', 'Lindqvist'
];

// ── Named leadership ────────────────────────────────────────────────────────

export const LEADERS = {
	ceo: 'emp_maya_lin',
	vpEngineering: 'emp_david_okafor',
	cpo: 'emp_priya_nair',
	vpSales: 'emp_marcus_vance',
	vpProduct: 'emp_elena_rostova',
	cfo: 'emp_sarah_jenkins',
	vpMarketing: 'emp_tomoko_sato',
	generalCounsel: 'emp_james_whitfield',
	vpCustomer: 'emp_aisha_rahman',
	vpOperations: 'emp_lucas_moreau',
	chiefOfStaff: 'emp_daniel_reyes',
	execAssistant: 'emp_hannah_brooks',
	commsLead: 'emp_claire_bennett',
	commsManager: 'emp_omar_haddad'
} as const;

interface NamedPerson {
	id: string;
	name: string;
	title: string;
	department: string;
	team: string;
	level: Level;
	jobFamily: string;
	office: OfficeKey;
	managerId: string | null;
	hireDate: string;
	arrangement: WorkArrangement;
}

const NAMED: NamedPerson[] = [
	{ id: LEADERS.ceo, name: 'Maya Lin', title: 'Chief Executive Officer', department: 'Executive', team: 'Office of the CEO', level: 'Executive', jobFamily: 'Executive', office: 'nyc', managerId: null, hireDate: '2016-03-01', arrangement: 'Hybrid' },
	{ id: LEADERS.chiefOfStaff, name: 'Daniel Reyes', title: 'Chief of Staff', department: 'Executive', team: 'Office of the CEO', level: 'Director', jobFamily: 'Executive', office: 'nyc', managerId: LEADERS.ceo, hireDate: '2020-06-15', arrangement: 'Hybrid' },
	{ id: LEADERS.execAssistant, name: 'Hannah Brooks', title: 'Executive Assistant to the CEO', department: 'Executive', team: 'Office of the CEO', level: 'IC3', jobFamily: 'Operations', office: 'nyc', managerId: LEADERS.ceo, hireDate: '2021-02-01', arrangement: 'On-site' },
	{ id: LEADERS.vpEngineering, name: 'David Okafor', title: 'VP Engineering', department: 'Engineering', team: 'Engineering Leadership', level: 'VP', jobFamily: 'Engineering', office: 'sf', managerId: LEADERS.ceo, hireDate: '2017-01-09', arrangement: 'Hybrid' },
	{ id: LEADERS.cpo, name: 'Priya Nair', title: 'Chief People Officer', department: 'People', team: 'People Leadership', level: 'Executive', jobFamily: 'People', office: 'nyc', managerId: LEADERS.ceo, hireDate: '2018-04-02', arrangement: 'Hybrid' },
	{ id: LEADERS.vpSales, name: 'Marcus Vance', title: 'VP Sales', department: 'Sales', team: 'Sales Leadership', level: 'VP', jobFamily: 'Sales', office: 'aus', managerId: LEADERS.ceo, hireDate: '2018-09-17', arrangement: 'Hybrid' },
	{ id: LEADERS.vpProduct, name: 'Elena Rostova', title: 'VP Product', department: 'Product & Design', team: 'Product Leadership', level: 'VP', jobFamily: 'Product Management', office: 'lon', managerId: LEADERS.ceo, hireDate: '2019-03-11', arrangement: 'Hybrid' },
	{ id: LEADERS.cfo, name: 'Sarah Jenkins', title: 'Chief Financial Officer', department: 'Finance', team: 'Finance Leadership', level: 'Executive', jobFamily: 'Finance', office: 'nyc', managerId: LEADERS.ceo, hireDate: '2019-08-05', arrangement: 'Hybrid' },
	{ id: LEADERS.vpMarketing, name: 'Tomoko Sato', title: 'VP Marketing', department: 'Marketing', team: 'Marketing Leadership', level: 'VP', jobFamily: 'Marketing', office: 'sf', managerId: LEADERS.ceo, hireDate: '2020-01-13', arrangement: 'Hybrid' },
	{ id: LEADERS.generalCounsel, name: 'James Whitfield', title: 'General Counsel', department: 'Legal', team: 'Legal', level: 'VP', jobFamily: 'Legal', office: 'nyc', managerId: LEADERS.ceo, hireDate: '2020-10-19', arrangement: 'Hybrid' },
	{ id: LEADERS.vpCustomer, name: 'Aisha Rahman', title: 'VP Customer Experience', department: 'Customer Success', team: 'Customer Leadership', level: 'VP', jobFamily: 'Customer Success', office: 'aus', managerId: LEADERS.ceo, hireDate: '2019-05-20', arrangement: 'Hybrid' },
	{ id: LEADERS.vpOperations, name: 'Lucas Moreau', title: 'VP Operations', department: 'Operations & IT', team: 'Operations Leadership', level: 'VP', jobFamily: 'Operations', office: 'tor', managerId: LEADERS.ceo, hireDate: '2018-11-05', arrangement: 'Hybrid' },
	{ id: LEADERS.commsLead, name: 'Claire Bennett', title: 'Internal Comms Lead', department: 'People', team: 'Internal Communications', level: 'M1', jobFamily: 'People', office: 'nyc', managerId: LEADERS.cpo, hireDate: '2021-07-12', arrangement: 'Hybrid' },
	{ id: LEADERS.commsManager, name: 'Omar Haddad', title: 'Internal Comms Manager', department: 'People', team: 'Internal Communications', level: 'IC3', jobFamily: 'People', office: 'lon', managerId: LEADERS.commsLead, hireDate: '2023-02-06', arrangement: 'Remote' }
];

// ── Org structure ───────────────────────────────────────────────────────────

interface TeamDef {
	name: string;
	/** Headcount including the team manager. */
	size: number;
	role: string;
	/** Director group this team rolls up to (index into DeptDef.directors), or -1 for VP directly. */
	group: number;
}

interface DeptDef {
	name: string;
	headId: string;
	jobFamily: string;
	managerRole: string;
	directors: string[];
	offices: [OfficeKey, number][];
	arrangement: [WorkArrangement, number][];
	teams: TeamDef[];
}

const STD_ARR: [WorkArrangement, number][] = [['Hybrid', 55], ['Remote', 30], ['On-site', 15]];

const DEPARTMENTS: DeptDef[] = [
	{
		name: 'Engineering',
		headId: LEADERS.vpEngineering,
		jobFamily: 'Engineering',
		managerRole: 'Engineering Manager',
		directors: ['Platform', 'Product Engineering', 'Infrastructure'],
		offices: [['sf', 30], ['nyc', 14], ['aus', 10], ['tor', 10], ['ber', 13], ['lon', 8], ['dub', 5], ['syd', 5], ['sin', 5]],
		arrangement: [['Hybrid', 45], ['Remote', 45], ['On-site', 10]],
		teams: [
			{ name: 'API Platform', size: 18, role: 'Software Engineer', group: 0 },
			{ name: 'Data Platform', size: 17, role: 'Data Engineer', group: 0 },
			{ name: 'Developer Experience', size: 13, role: 'Software Engineer', group: 0 },
			{ name: 'Identity & Access', size: 12, role: 'Software Engineer', group: 0 },
			{ name: 'Web App', size: 22, role: 'Software Engineer', group: 1 },
			{ name: 'Mobile', size: 17, role: 'Mobile Engineer', group: 1 },
			{ name: 'Integrations', size: 16, role: 'Software Engineer', group: 1 },
			{ name: 'Growth Engineering', size: 14, role: 'Software Engineer', group: 1 },
			{ name: 'Payments', size: 14, role: 'Software Engineer', group: 1 },
			{ name: 'Search & Insights', size: 13, role: 'Software Engineer', group: 1 },
			{ name: 'Site Reliability', size: 16, role: 'Site Reliability Engineer', group: 2 },
			{ name: 'Cloud Infrastructure', size: 15, role: 'Infrastructure Engineer', group: 2 },
			{ name: 'Security Engineering', size: 13, role: 'Security Engineer', group: 2 },
			{ name: 'Quality Engineering', size: 11, role: 'QA Engineer', group: 2 }
		]
	},
	{
		name: 'Product & Design',
		headId: LEADERS.vpProduct,
		jobFamily: 'Product Management',
		managerRole: 'Group Product Manager',
		directors: ['Product', 'Design'],
		offices: [['sf', 30], ['nyc', 25], ['lon', 25], ['ber', 10], ['tor', 10]],
		arrangement: STD_ARR,
		teams: [
			{ name: 'Core Product', size: 12, role: 'Product Manager', group: 0 },
			{ name: 'Platform Product', size: 10, role: 'Product Manager', group: 0 },
			{ name: 'Growth Product', size: 9, role: 'Product Manager', group: 0 },
			{ name: 'Product Design', size: 16, role: 'Product Designer', group: 1 },
			{ name: 'UX Research', size: 7, role: 'UX Researcher', group: 1 }
		]
	},
	{
		name: 'Sales',
		headId: LEADERS.vpSales,
		jobFamily: 'Sales',
		managerRole: 'Sales Manager',
		directors: ['North America Sales', 'International Sales'],
		offices: [['nyc', 28], ['aus', 22], ['sf', 10], ['tor', 6], ['lon', 14], ['dub', 6], ['syd', 8], ['sin', 6]],
		arrangement: [['Hybrid', 45], ['Remote', 25], ['On-site', 30]],
		teams: [
			{ name: 'Enterprise East', size: 15, role: 'Account Executive', group: 0 },
			{ name: 'Enterprise West', size: 14, role: 'Account Executive', group: 0 },
			{ name: 'Mid-Market', size: 16, role: 'Account Executive', group: 0 },
			{ name: 'Sales Development', size: 18, role: 'Sales Development Rep', group: 0 },
			{ name: 'EMEA Sales', size: 15, role: 'Account Executive', group: 1 },
			{ name: 'APAC Sales', size: 11, role: 'Account Executive', group: 1 },
			{ name: 'Sales Engineering', size: 8, role: 'Solutions Engineer', group: -1 }
		]
	},
	{
		name: 'Customer Success',
		headId: LEADERS.vpCustomer,
		jobFamily: 'Customer Success',
		managerRole: 'Customer Success Manager Lead',
		directors: ['Customer Success'],
		offices: [['nyc', 25], ['aus', 30], ['sf', 10], ['lon', 15], ['dub', 10], ['syd', 10]],
		arrangement: STD_ARR,
		teams: [
			{ name: 'Strategic Accounts', size: 15, role: 'Customer Success Manager', group: 0 },
			{ name: 'Scaled Success', size: 17, role: 'Customer Success Manager', group: 0 },
			{ name: 'Onboarding', size: 14, role: 'Implementation Consultant', group: 0 },
			{ name: 'Renewals', size: 10, role: 'Renewals Manager', group: 0 },
			{ name: 'Customer Education', size: 7, role: 'Education Specialist', group: -1 }
		]
	},
	{
		name: 'Support',
		headId: LEADERS.vpCustomer,
		jobFamily: 'Support',
		managerRole: 'Support Team Lead',
		directors: ['Global Support'],
		offices: [['aus', 45], ['dub', 30], ['sin', 25]],
		arrangement: [['On-site', 70], ['Hybrid', 25], ['Remote', 5]],
		teams: [
			{ name: 'Frontline Support AMER', size: 20, role: 'Support Specialist', group: 0 },
			{ name: 'Frontline Support EMEA', size: 16, role: 'Support Specialist', group: 0 },
			{ name: 'Frontline Support APAC', size: 13, role: 'Support Specialist', group: 0 },
			{ name: 'Technical Support', size: 12, role: 'Technical Support Engineer', group: 0 },
			{ name: 'Support Operations', size: 5, role: 'Support Operations Analyst', group: 0 }
		]
	},
	{
		name: 'Marketing',
		headId: LEADERS.vpMarketing,
		jobFamily: 'Marketing',
		managerRole: 'Marketing Manager',
		directors: ['Growth Marketing'],
		offices: [['sf', 35], ['nyc', 30], ['lon', 20], ['syd', 5], ['tor', 10]],
		arrangement: STD_ARR,
		teams: [
			{ name: 'Product Marketing', size: 10, role: 'Product Marketing Manager', group: -1 },
			{ name: 'Demand Generation', size: 11, role: 'Demand Gen Manager', group: 0 },
			{ name: 'Brand & Content', size: 10, role: 'Content Strategist', group: 0 },
			{ name: 'Communications & PR', size: 5, role: 'Communications Manager', group: -1 },
			{ name: 'Marketing Operations', size: 6, role: 'Marketing Ops Specialist', group: 0 }
		]
	},
	{
		name: 'People',
		headId: LEADERS.cpo,
		jobFamily: 'People',
		managerRole: 'People Manager',
		directors: [],
		offices: [['nyc', 45], ['sf', 15], ['lon', 20], ['aus', 10], ['tor', 10]],
		arrangement: STD_ARR,
		teams: [
			{ name: 'People Partners', size: 8, role: 'People Partner', group: -1 },
			{ name: 'Talent Acquisition', size: 10, role: 'Recruiter', group: -1 },
			{ name: 'Total Rewards', size: 5, role: 'Benefits Specialist', group: -1 },
			{ name: 'People Operations', size: 5, role: 'People Ops Specialist', group: -1 }
		]
	},
	{
		name: 'Finance',
		headId: LEADERS.cfo,
		jobFamily: 'Finance',
		managerRole: 'Finance Manager',
		directors: ['Controller'],
		offices: [['nyc', 60], ['tor', 15], ['lon', 15], ['dub', 10]],
		arrangement: [['Hybrid', 65], ['Remote', 15], ['On-site', 20]],
		teams: [
			{ name: 'Accounting', size: 9, role: 'Accountant', group: 0 },
			{ name: 'FP&A', size: 7, role: 'Financial Analyst', group: -1 },
			{ name: 'Revenue Operations', size: 6, role: 'RevOps Analyst', group: -1 },
			{ name: 'Procurement', size: 3, role: 'Procurement Specialist', group: 0 }
		]
	},
	{
		name: 'Legal',
		headId: LEADERS.generalCounsel,
		jobFamily: 'Legal',
		managerRole: 'Senior Counsel',
		directors: [],
		offices: [['nyc', 60], ['lon', 25], ['sf', 15]],
		arrangement: [['Hybrid', 70], ['Remote', 15], ['On-site', 15]],
		teams: [
			{ name: 'Commercial Legal', size: 4, role: 'Counsel', group: -1 },
			{ name: 'Privacy & Compliance', size: 4, role: 'Compliance Counsel', group: -1 }
		]
	},
	{
		name: 'Operations & IT',
		headId: LEADERS.vpOperations,
		jobFamily: 'Operations',
		managerRole: 'Operations Manager',
		directors: ['IT'],
		offices: [['tor', 25], ['nyc', 30], ['sf', 15], ['lon', 15], ['aus', 15]],
		arrangement: [['Hybrid', 45], ['On-site', 40], ['Remote', 15]],
		teams: [
			{ name: 'IT Service Desk', size: 9, role: 'IT Support Specialist', group: 0 },
			{ name: 'Corporate Systems', size: 7, role: 'Systems Administrator', group: 0 },
			{ name: 'Workplace', size: 8, role: 'Workplace Coordinator', group: -1 },
			{ name: 'Business Operations', size: 6, role: 'Business Operations Analyst', group: -1 }
		]
	}
];

const LEVEL_PREFIX: Record<string, string> = {
	IC1: 'Associate ',
	IC2: '',
	IC3: 'Senior ',
	IC4: 'Staff ',
	IC5: 'Principal '
};

const IC_LEVELS: [Level, number][] = [['IC1', 15], ['IC2', 35], ['IC3', 30], ['IC4', 14], ['IC5', 6]];

// ── Generator ───────────────────────────────────────────────────────────────

function slug(s: string) {
	return s
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z]+/g, '.')
		.replace(/^\.|\.$/g, '');
}

function defaultChannels(): ChannelReachability {
	return {
		slack: { reachable: true },
		teams: { reachable: true },
		email: { reachable: true }
	};
}

function monthsBetween(from: string, to: string) {
	return Math.max(0, Math.floor(diffDays(from, to) / 30.44));
}

function generate(): Employee[] {
	const rng = createRng(20261220);
	const usedNames = new Set<string>(NAMED.map((n) => n.name));
	const usedEmails = new Set<string>();
	const people: Employee[] = [];
	let seq = 1;

	const email = (name: string) => {
		const base = slug(name);
		let candidate = `${base}@northstarlabs.com`;
		let i = 2;
		while (usedEmails.has(candidate)) candidate = `${base}${i++}@northstarlabs.com`;
		usedEmails.add(candidate);
		return candidate;
	};

	const uniqueName = () => {
		for (;;) {
			const n = `${rng.pick(FIRST_NAMES)} ${rng.pick(LAST_NAMES)}`;
			if (!usedNames.has(n)) {
				usedNames.add(n);
				return n;
			}
		}
	};

	const hireDateFor = (minDaysAgo: number, maxDaysAgo: number, exponent = 1.4) => {
		const days = Math.floor(minDaysAgo + (maxDaysAgo - minDaysAgo) * Math.pow(rng.next(), exponent));
		return addDays(TODAY, -days);
	};

	const make = (p: {
		id?: string;
		name?: string;
		title: string;
		department: string;
		team: string;
		level: Level;
		jobFamily: string;
		office: OfficeKey;
		managerId: string | null;
		hireDate: string;
		arrangement: WorkArrangement;
	}): Employee => {
		const name = p.name ?? uniqueName();
		const office = OFFICES[p.office];
		const remote = p.arrangement === 'Remote';
		const e: Employee = {
			id: p.id ?? `emp_${String(seq++).padStart(4, '0')}`,
			name,
			firstName: name.split(' ')[0]!,
			email: email(name),
			title: p.title,
			department: p.department,
			team: p.team,
			level: p.level,
			jobFamily: p.jobFamily,
			location: remote ? `Remote (${COUNTRY_SHORT[office.country]})` : office.city,
			country: office.country,
			timezone: office.timezone,
			managerId: p.managerId,
			hireDate: p.hireDate,
			tenureMonths: monthsBetween(p.hireDate, TODAY),
			employmentType: 'Full-time',
			workArrangement: p.arrangement,
			suppression: 'none',
			channels: defaultChannels()
		};
		people.push(e);
		return e;
	};

	for (const n of NAMED) make({ ...n });

	const totalPlanned = DEPARTMENTS.reduce(
		(s, d) => s + d.directors.length + d.teams.reduce((t, x) => t + x.size, 0),
		0
	);
	// Last team absorbs any difference so the directory is exactly TOTAL_HEADCOUNT.
	const delta = TOTAL_HEADCOUNT - NAMED.length - totalPlanned;
	const lastDept = DEPARTMENTS[DEPARTMENTS.length - 1]!;
	lastDept.teams[lastDept.teams.length - 1]!.size += delta;

	for (const dept of DEPARTMENTS) {
		const pickOffice = () => rng.weighted(dept.offices);
		const pickArr = () => rng.weighted(dept.arrangement);

		const directorIds = dept.directors.map((group) => {
			const office = pickOffice();
			return make({
				title: `Director, ${group}`,
				department: dept.name,
				team: `${group} Leadership`,
				level: 'Director',
				jobFamily: dept.jobFamily,
				office,
				managerId: dept.headId,
				hireDate: hireDateFor(700, 2900, 0.8),
				arrangement: 'Hybrid'
			}).id;
		});

		for (const team of dept.teams) {
			const managerOf = team.group >= 0 ? directorIds[team.group]! : dept.headId;
			const teamOffice = pickOffice();
			const mgr = make({
				title: `${dept.managerRole}, ${team.name}`,
				department: dept.name,
				team: team.name,
				level: team.size >= 15 ? 'M2' : 'M1',
				jobFamily: dept.jobFamily,
				office: teamOffice,
				managerId: managerOf,
				hireDate: hireDateFor(400, 2800, 0.9),
				arrangement: pickArr() === 'Remote' ? 'Remote' : 'Hybrid'
			});
			for (let i = 1; i < team.size; i++) {
				const level = rng.weighted(IC_LEVELS);
				// Teams cluster around a hub office, with some spread.
				const office = rng.next() < 0.6 ? teamOffice : pickOffice();
				make({
					title: `${LEVEL_PREFIX[level]}${team.role}`,
					department: dept.name,
					team: team.name,
					level,
					jobFamily: dept.jobFamily,
					office,
					managerId: mgr.id,
					hireDate: hireDateFor(level === 'IC1' ? 0 : 20, 3400),
					arrangement: pickArr()
				});
			}
		}
	}

	applyEmploymentTypes(people, rng);
	applySuppressions(people, rng);
	applyMissingLocations(people, rng);
	applyChannelReachability(people, rng);
	return people;
}

const namedIds = new Set(NAMED.map((n) => n.id));
const isIC = (e: Employee) => e.level.startsWith('IC') && !namedIds.has(e.id);

function takeFrom(pool: Employee[], n: number, rng: ReturnType<typeof createRng>): Employee[] {
	return rng.shuffle(pool).slice(0, n);
}

function applyEmploymentTypes(people: Employee[], rng: ReturnType<typeof createRng>) {
	const ics = people.filter(isIC);
	// Interns: recent hires at IC1 in Engineering / Product & Design / Marketing.
	const internPool = ics.filter((e) =>
		['Engineering', 'Product & Design', 'Marketing'].includes(e.department)
	);
	for (const e of takeFrom(internPool, 14, rng)) {
		e.employmentType = 'Intern';
		e.level = 'IC1';
		e.title = `${e.title.replace(/^(Associate|Senior|Staff|Principal) /, '')} Intern`;
		e.hireDate = addDays(TODAY, -rng.int(10, 120));
		e.tenureMonths = monthsBetween(e.hireDate, TODAY);
		e.workArrangement = 'Hybrid';
	}
	const contractorPool = ics.filter(
		(e) => e.employmentType === 'Full-time' && ['Engineering', 'Marketing', 'Support', 'Product & Design', 'Operations & IT'].includes(e.department)
	);
	for (const e of takeFrom(contractorPool, 28, rng)) {
		e.employmentType = 'Contractor';
		e.title = `${e.title} (Contractor)`;
		e.email = e.email.replace('@northstarlabs.com', '@ext.northstarlabs.com');
	}
	const ptPool = ics.filter(
		(e) => e.employmentType === 'Full-time' && ['Support', 'People', 'Operations & IT', 'Finance'].includes(e.department)
	);
	for (const e of takeFrom(ptPool, 12, rng)) e.employmentType = 'Part-time';
}

function applySuppressions(people: Employee[], rng: ReturnType<typeof createRng>) {
	const eligible = people.filter((e) => !namedIds.has(e.id) && e.employmentType !== 'Intern');
	// Guarantee a couple of US managers are on leave so "US Managers excl. On Leave" differs.
	const usManagers = eligible.filter(
		(e) => (e.level === 'M1' || e.level === 'M2') && e.country === 'United States'
	);
	const loaManagers = takeFrom(usManagers, 2, rng);
	loaManagers.forEach((e) => (e.suppression = 'leave_of_absence'));
	const free = () => eligible.filter((e) => e.suppression === 'none');
	takeFrom(free().filter(isIC), 9, rng).forEach((e) => (e.suppression = 'leave_of_absence'));
	takeFrom(free().filter(isIC), 6, rng).forEach((e) => (e.suppression = 'notice_period'));
	takeFrom(
		free().filter((e) => isIC(e) && ['Sales', 'Finance', 'Customer Success'].includes(e.department)),
		3,
		rng
	).forEach((e) => (e.suppression = 'legal_hold'));
}

function applyMissingLocations(people: Employee[], rng: ReturnType<typeof createRng>) {
	const pool = people.filter(
		(e) => isIC(e) && e.suppression === 'none' && !isNonEmployee(e)
	);
	for (const e of takeFrom(pool, 18, rng)) e.location = null;
}

function applyChannelReachability(people: Employee[], rng: ReturnType<typeof createRng>) {
	const total = people.length;
	const slackTarget = Math.round(total * 0.06); // ~94% reachable
	const teamsTarget = Math.round(total * 0.19); // ~81% reachable

	// 1. Frontline support staff without corporate chat accounts.
	const frontline = takeFrom(
		people.filter(
			(e) =>
				isIC(e) &&
				e.team.startsWith('Frontline Support') &&
				e.workArrangement === 'On-site' &&
				e.employmentType !== 'Contractor'
		),
		22,
		rng
	);
	for (const e of frontline) {
		e.channels.slack = { reachable: false, reason: 'Email-only frontline staff' };
		e.channels.teams = { reachable: false, reason: 'Email-only frontline staff' };
	}

	// 2. Contractors don't get a Teams license.
	for (const e of people.filter((p) => p.employmentType === 'Contractor')) {
		e.channels.teams = { reachable: false, reason: 'Contractor — no Teams license' };
	}

	// 3. Top up Slack gaps with account-level issues.
	const slackReasons = [
		'Slack account deactivated — pending re-invite',
		'Not provisioned in Slack (SCIM sync error)',
		'Slack DMs from apps disabled by user'
	];
	const slackShort = slackTarget - people.filter((e) => !e.channels.slack.reachable).length;
	takeFrom(
		people.filter((e) => e.channels.slack.reachable && !namedIds.has(e.id)),
		Math.max(0, slackShort),
		rng
	).forEach((e, i) => (e.channels.slack = { reachable: false, reason: slackReasons[i % slackReasons.length] }));

	// 4. Top up Teams gaps: app not installed / not signed in.
	const teamsReasons = ['Teams app not installed', 'Teams app not installed', 'Never signed in to Teams'];
	const teamsShort = teamsTarget - people.filter((e) => !e.channels.teams.reachable).length;
	takeFrom(
		people.filter((e) => e.channels.teams.reachable && !namedIds.has(e.id)),
		Math.max(0, teamsShort),
		rng
	).forEach((e, i) => (e.channels.teams = { reachable: false, reason: teamsReasons[i % teamsReasons.length] }));

	// 5. Mobile-only Teams users (field sales, on-site staff) — older Adaptive Card renderer.
	takeFrom(
		people.filter(
			(e) => e.channels.teams.reachable && (e.department === 'Sales' || e.workArrangement === 'On-site')
		),
		38,
		rng
	).forEach((e) => (e.channels.teams = { reachable: true, mobileOnly: true }));
}

// ── Exports & indexes ───────────────────────────────────────────────────────

export const employees: Employee[] = generate();

export const employeeById: Map<string, Employee> = new Map(employees.map((e) => [e.id, e]));

export const directReports: Map<string, string[]> = (() => {
	const m = new Map<string, string[]>();
	for (const e of employees) {
		if (!e.managerId) continue;
		const arr = m.get(e.managerId) ?? [];
		arr.push(e.id);
		m.set(e.managerId, arr);
	}
	return m;
})();

export const managerIds: Set<string> = new Set(directReports.keys());

export function getEmployee(id: string | null | undefined): Employee | undefined {
	return id ? employeeById.get(id) : undefined;
}

/** Everyone (recursively) reporting into a manager — "Everyone under David Okafor". */
export function descendantsOf(managerId: string): Set<string> {
	const out = new Set<string>();
	const stack = [...(directReports.get(managerId) ?? [])];
	while (stack.length) {
		const id = stack.pop()!;
		if (out.has(id)) continue;
		out.add(id);
		stack.push(...(directReports.get(id) ?? []));
	}
	return out;
}

/** Management chain from direct manager up to the CEO. */
export function managementChain(id: string): Employee[] {
	const chain: Employee[] = [];
	let cur = getEmployee(getEmployee(id)?.managerId);
	while (cur && chain.length < 12) {
		chain.push(cur);
		cur = getEmployee(cur.managerId);
	}
	return chain;
}

export function isNonEmployee(e: Employee): boolean {
	return e.employmentType === 'Contractor' || e.employmentType === 'Intern';
}

// Distinct attribute values (for rule-builder pickers).
const distinct = <K extends keyof Employee>(k: K) =>
	[...new Set(employees.map((e) => e[k]).filter((v) => v !== null))].sort() as string[];

export const ATTRIBUTE_VALUES = {
	department: distinct('department'),
	team: distinct('team'),
	location: distinct('location'),
	country: distinct('country'),
	region: ['AMER', 'EMEA', 'APAC'],
	level: ['IC1', 'IC2', 'IC3', 'IC4', 'IC5', 'M1', 'M2', 'Director', 'VP', 'Executive'],
	jobFamily: distinct('jobFamily'),
	employmentType: ['Full-time', 'Part-time', 'Contractor', 'Intern'] as EmploymentType[],
	workArrangement: ['Remote', 'Hybrid', 'On-site'] as WorkArrangement[],
	suppression: ['none', 'leave_of_absence', 'notice_period', 'legal_hold']
};

/** Leaders who can appear as "Leader via the app" senders. */
export const SENDER_LEADERS: Employee[] = employees.filter(
	(e) => e.level === 'Executive' || e.level === 'VP'
);
