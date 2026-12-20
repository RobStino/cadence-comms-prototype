/** Timezone-independent helpers for naive "YYYY-MM-DD" / "YYYY-MM-DDTHH:mm" strings. */
import { HQ_UTC_OFFSET } from './clock';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
	'January', 'February', 'March', 'April', 'May', 'June',
	'July', 'August', 'September', 'October', 'November', 'December'
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export { MONTHS, MONTHS_LONG, WEEKDAYS, WEEKDAYS_LONG };

function toUtcDate(day: string): Date {
	const [y, m, d] = day.slice(0, 10).split('-').map(Number);
	return new Date(Date.UTC(y!, m! - 1, d!));
}

function fromUtcDate(dt: Date): string {
	return dt.toISOString().slice(0, 10);
}

export const dayOf = (datetime: string) => datetime.slice(0, 10);
export const timeOf = (datetime: string) => (datetime.length > 10 ? datetime.slice(11, 16) : '00:00');

export function addDays(day: string, n: number): string {
	const dt = toUtcDate(day);
	dt.setUTCDate(dt.getUTCDate() + n);
	return fromUtcDate(dt);
}

export function addMonths(day: string, n: number): string {
	const dt = toUtcDate(day);
	dt.setUTCDate(1);
	dt.setUTCMonth(dt.getUTCMonth() + n);
	return fromUtcDate(dt);
}

export function weekday(day: string): number {
	return toUtcDate(day).getUTCDay();
}

export function isWeekend(day: string): boolean {
	const w = weekday(day);
	return w === 0 || w === 6;
}

/** Days between two dates (b − a). */
export function diffDays(a: string, b: string): number {
	return Math.round((toUtcDate(b).getTime() - toUtcDate(a).getTime()) / 86_400_000);
}

/** Minutes between two naive datetimes (b − a). */
export function diffMinutes(a: string, b: string): number {
	return Math.round((toInstant(b).getTime() - toInstant(a).getTime()) / 60_000);
}

/** Monday-based week start. */
export function startOfWeek(day: string): string {
	const w = weekday(day);
	return addDays(day, -((w + 6) % 7));
}

export function startOfMonth(day: string): string {
	return day.slice(0, 8) + '01';
}

export function eachDay(from: string, to: string): string[] {
	const out: string[] = [];
	for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
	return out;
}

/** 6×7 grid of days for a month view (Monday-first). */
export function monthGrid(monthDay: string): string[] {
	const start = startOfWeek(startOfMonth(monthDay));
	return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

/** Absolute instant for a naive HQ datetime. */
export function toInstant(datetime: string): Date {
	const s = datetime.length === 10 ? `${datetime}T00:00` : datetime.slice(0, 16);
	return new Date(`${s}:00${HQ_UTC_OFFSET}`);
}

/** Local hour (0–23, fractional) in a timezone for a naive HQ datetime. */
export function localHourIn(datetime: string, timeZone: string): { hour: number; day: string } {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone,
		hourCycle: 'h23',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit'
	}).formatToParts(toInstant(datetime));
	const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '0';
	return {
		hour: Number(get('hour')) + Number(get('minute')) / 60,
		day: `${get('year')}-${get('month')}-${get('day')}`
	};
}

export function formatDay(day: string, opts: { weekday?: boolean; year?: boolean } = {}): string {
	const [y, m, d] = day.split('-').map(Number);
	const base = `${MONTHS[m! - 1]} ${d}`;
	const wd = opts.weekday ? `${WEEKDAYS[weekday(day)]}, ` : '';
	return `${wd}${base}${opts.year ? `, ${y}` : ''}`;
}

export function formatTime(time: string): string {
	const [h, m] = time.split(':').map(Number);
	const suffix = h! >= 12 ? 'pm' : 'am';
	const h12 = h! % 12 === 0 ? 12 : h! % 12;
	return m === 0 ? `${h12}${suffix}` : `${h12}:${String(m).padStart(2, '0')}${suffix}`;
}

export function formatDateTime(datetime: string, opts: { weekday?: boolean } = { weekday: true }): string {
	return `${formatDay(dayOf(datetime), opts)} · ${formatTime(timeOf(datetime))}`;
}

export function formatMonth(day: string): string {
	const [y, m] = day.split('-').map(Number);
	return `${MONTHS_LONG[m! - 1]} ${y}`;
}

/** Human relative phrase: "in 22h", "in 3 days", "2 days ago". */
export function relativeFrom(now: string, target: string): string {
	const mins = diffMinutes(now, target);
	const abs = Math.abs(mins);
	const unit =
		abs < 60 ? `${abs}m` : abs < 60 * 48 ? `${Math.round(abs / 60)}h` : `${Math.round(abs / 1440)} days`;
	return mins >= 0 ? `in ${unit}` : `${unit} ago`;
}
