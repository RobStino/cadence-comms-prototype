import type { BlockType } from '$lib/types';
import Heading from 'lucide-svelte/icons/heading';
import TextIcon from 'lucide-svelte/icons/text-align-start';
import ImageIcon from 'lucide-svelte/icons/image';
import Info from 'lucide-svelte/icons/info';
import Quote from 'lucide-svelte/icons/quote';
import MousePointerClick from 'lucide-svelte/icons/mouse-pointer-click';
import LinkIcon from 'lucide-svelte/icons/link';
import Minus from 'lucide-svelte/icons/minus';
import ThumbsUp from 'lucide-svelte/icons/thumbs-up';
import Vote from 'lucide-svelte/icons/vote';
import Star from 'lucide-svelte/icons/star';
import CalendarCheck from 'lucide-svelte/icons/calendar-check';

export const BLOCK_ICONS: Record<BlockType, typeof Heading> = {
	headline: Heading,
	richtext: TextIcon,
	image: ImageIcon,
	callout: Info,
	quote: Quote,
	button: MousePointerClick,
	link: LinkIcon,
	divider: Minus,
	acknowledge: ThumbsUp,
	poll: Vote,
	rating: Star,
	rsvp: CalendarCheck
};
