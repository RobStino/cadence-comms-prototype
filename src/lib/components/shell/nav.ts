import CalendarDays from 'lucide-svelte/icons/calendar-days';
import PenSquare from 'lucide-svelte/icons/square-pen';
import Users from 'lucide-svelte/icons/users';

export const NAV_ITEMS = [
	{ href: '/', label: 'Calendar', description: 'Comms calendar & planning', icon: CalendarDays },
	{ href: '/composer', label: 'Composer', description: 'Write & send messages', icon: PenSquare },
	{ href: '/audiences', label: 'Audiences', description: 'People & audiences', icon: Users }
] as const;

export type NavItem = (typeof NAV_ITEMS)[number];
