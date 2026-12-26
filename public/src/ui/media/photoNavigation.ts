import type { Place } from '../../data/places.js';
import { t } from '../../i18n/i18n.js';
import { getIcon } from '../../utils/Icons.js';
import type { Dialog } from './Dialog.js';

const PREV = '.photo-nav-prev';
const NEXT = '.photo-nav-next';

export interface PhotoDialogOptions {
    place: Place;
    index: number;
    /** Selector of the element that gets the focus when the dialog opens */
    initialFocus?: string;
    onClose: () => void;
    /** Called when the next photo needs the other kind of dialog */
    onSwitch: (index: number, initialFocus: string) => void;
}

/** Previous/next buttons shared by the photo and 360° dialogs */
export function navButtonsHtml(place: Place): string {
    if (place.photos.length < 2) return '';
    return `
        <button type="button" class="icon-btn icon-btn-lg photo-nav-btn photo-nav-prev" aria-label="${t('modal.prev')}">
            ${getIcon('ChevronLeft')}
        </button>
        <button type="button" class="icon-btn icon-btn-lg photo-nav-btn photo-nav-next" aria-label="${t('modal.next')}">
            ${getIcon('ChevronRight')}
        </button>
    `;
}

/**
 * Steps through the photos of a place with the buttons and arrow keys
 */
export class PhotoNavigation {
    index: number;

    constructor(private options: PhotoDialogOptions, private show: (index: number) => void) {
        this.index = options.index;
    }

    attach(dialog: Dialog) {
        dialog.element.querySelector(PREV)?.addEventListener('click', () => this.step(dialog, -1));
        dialog.element.querySelector(NEXT)?.addEventListener('click', () => this.step(dialog, 1));
        this.update(dialog);
        this.show(this.index);
    }

    handleKey(dialog: Dialog, event: KeyboardEvent) {
        if (event.key === 'ArrowLeft') this.step(dialog, -1);
        else if (event.key === 'ArrowRight') this.step(dialog, 1);
    }

    private step(dialog: Dialog, delta: -1 | 1) {
        const { photos } = this.options.place;
        const next = this.index + delta;
        if (next < 0 || next >= photos.length) return;

        const focus = delta < 0 ? PREV : NEXT;
        if (photos[next].isPhotosphere !== photos[this.index].isPhotosphere) {
            this.options.onSwitch(next, focus);
            return;
        }

        this.index = next;
        this.update(dialog);
        this.show(next);
    }

    private update(dialog: Dialog) {
        const total = this.options.place.photos.length;
        const counter = dialog.element.querySelector('.photo-counter');
        if (counter) counter.textContent = `${this.index + 1} / ${total}`;

        const prev = dialog.element.querySelector<HTMLButtonElement>(PREV);
        const next = dialog.element.querySelector<HTMLButtonElement>(NEXT);
        const focused = document.activeElement;
        if (prev) prev.disabled = this.index === 0;
        if (next) next.disabled = this.index === total - 1;

        // A button that disables itself would drop the focus out of the dialog
        if (focused === prev && prev?.disabled) dialog.focus(NEXT);
        else if (focused === next && next?.disabled) dialog.focus(PREV);
    }
}
