import { trapFocus } from '../../utils/focus.js';

export interface DialogOptions {
    className: string;
    label: string;
    html: string;
    /** Selector of the element that gets the focus; the close button by default */
    initialFocus?: string;
    onClose: () => void;
    onKeydown?: (event: KeyboardEvent) => void;
    onDestroy?: () => void;
}

const CLOSE_BUTTON = '[data-dialog-close]';

/**
 * Modal dialog shell: focus handling, Escape, backdrop click and clean removal
 */
export class Dialog {
    readonly element: HTMLDivElement;
    isOpen = true;

    constructor(private options: DialogOptions) {
        const element = document.createElement('div');
        element.className = options.className;
        element.setAttribute('role', 'dialog');
        element.setAttribute('aria-modal', 'true');
        element.setAttribute('aria-label', options.label);
        element.innerHTML = options.html;
        this.element = element;

        element.querySelector(CLOSE_BUTTON)?.addEventListener('click', () => options.onClose());
        this.bindBackdropClose();
        document.addEventListener('keydown', this.handleKeydown);
        document.body.appendChild(element);
        this.focus(options.initialFocus ?? CLOSE_BUTTON);
    }

    /** Focus the first enabled match, or the close button if there is none */
    focus(selector: string) {
        const target = this.element.querySelector<HTMLElement>(`${selector}:not([disabled])`)
            ?? this.element.querySelector<HTMLElement>(CLOSE_BUTTON);
        target?.focus({ preventScroll: true });
    }

    destroy() {
        if (!this.isOpen) return;
        this.isOpen = false;
        document.removeEventListener('keydown', this.handleKeydown);
        this.options.onDestroy?.();
        this.element.remove();
    }

    private handleKeydown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            this.options.onClose();
        } else if (event.key === 'Tab') {
            trapFocus(this.element, event);
        } else {
            this.options.onKeydown?.(event);
        }
    };

    /**
     * Close only when the press both starts and ends on the backdrop.
     * Prevents closing a 360° view when a look-around drag leaves the modal.
     */
    private bindBackdropClose() {
        let pressedOnBackdrop = false;

        this.element.addEventListener('pointerdown', (event) => {
            pressedOnBackdrop = event.target === this.element;
        });
        this.element.addEventListener('click', (event) => {
            if (event.target === this.element && pressedOnBackdrop) this.options.onClose();
            pressedOnBackdrop = false;
        });
    }
}
