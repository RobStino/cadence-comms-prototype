import { Dialog as SheetPrimitive } from 'bits-ui';
import Content, { sheetVariants, type Side } from './sheet-content.svelte';
import Header from './sheet-header.svelte';
import Footer from './sheet-footer.svelte';
import Body from './sheet-body.svelte';
import Title from '../dialog/dialog-title.svelte';
import Description from '../dialog/dialog-description.svelte';

const Root = SheetPrimitive.Root;
const Trigger = SheetPrimitive.Trigger;
const Close = SheetPrimitive.Close;

export {
	Root, Trigger, Close, Content, Header, Footer, Body, Title, Description, sheetVariants, type Side,
	Root as Sheet, Trigger as SheetTrigger, Close as SheetClose, Content as SheetContent,
	Header as SheetHeader, Footer as SheetFooter, Body as SheetBody, Title as SheetTitle,
	Description as SheetDescription
};
