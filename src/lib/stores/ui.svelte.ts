/** App-shell UI state: sidebar, mobile nav and lightweight toasts. */

export interface Toast {
	id: number;
	title: string;
	description?: string;
	tone: 'default' | 'success' | 'warning' | 'danger';
	action?: { label: string; onClick: () => void };
}

class UiStore {
	sidebarCollapsed = $state(false);
	mobileNavOpen = $state(false);
	toasts = $state<Toast[]>([]);
	#seq = 0;

	toggleSidebar() {
		this.sidebarCollapsed = !this.sidebarCollapsed;
	}

	toast(t: Omit<Toast, 'id' | 'tone'> & { tone?: Toast['tone']; duration?: number }) {
		const id = ++this.#seq;
		this.toasts.push({ tone: 'default', ...t, id });
		setTimeout(() => this.dismiss(id), t.duration ?? 4500);
		return id;
	}

	dismiss(id: number) {
		this.toasts = this.toasts.filter((t) => t.id !== id);
	}
}

export const ui = new UiStore();
