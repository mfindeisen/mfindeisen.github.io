import { germanStrings, uiStrings, type Dict } from './strings.js';

export type Locale = 'en' | 'de';

const STORAGE_KEY = 'portfolio-locale';
const DEFAULT_LOCALE: Locale = 'en';

let currentLocale: Locale = DEFAULT_LOCALE;
let scopes: HTMLElement[] = [];

/** English texts as written in index.html, kept so the page can switch back to them */
const originals = new Map<string, string>();

export function isLocale(value: unknown): value is Locale {
    return value === 'en' || value === 'de';
}

function detectLocale(): Locale {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (isLocale(stored)) return stored;
    } catch {
        // ignore private-mode / blocked storage
    }
    const preferred = navigator.languages?.[0] ?? navigator.language ?? '';
    return preferred.toLowerCase().startsWith('de') ? 'de' : DEFAULT_LOCALE;
}

function lookup(dict: Dict, key: string): string | undefined {
    let cur: string | Dict | undefined = dict;
    for (const part of key.split('.')) {
        if (!cur || typeof cur === 'string') return undefined;
        cur = cur[part];
    }
    return typeof cur === 'string' ? cur : undefined;
}

function format(value: string, params?: Record<string, string | number>): string {
    if (!params) return value;
    for (const [name, param] of Object.entries(params)) {
        value = value.replaceAll(`{${name}}`, String(param));
    }
    return value;
}

/** UI strings outside the overlays; English only. */
export function t(key: string, params?: Record<string, string | number>): string {
    return format(lookup(uiStrings, key) ?? key, params);
}

type Binding = {
    attribute: string;
    read: (el: HTMLElement) => string;
    write: (el: HTMLElement, value: string) => void;
};

/** Which part of an element a data-i18n* attribute translates */
const BINDINGS: Binding[] = [
    { attribute: 'data-i18n', read: (el) => el.textContent ?? '', write: (el, value) => { el.textContent = value; } },
    { attribute: 'data-i18n-html', read: (el) => el.innerHTML, write: (el, value) => { el.innerHTML = value; } },
    { attribute: 'data-i18n-aria', read: (el) => el.getAttribute('aria-label') ?? '', write: (el, value) => el.setAttribute('aria-label', value) },
    { attribute: 'data-i18n-alt', read: (el) => el.getAttribute('alt') ?? '', write: (el, value) => el.setAttribute('alt', value) }
];

function forEachBinding(root: HTMLElement, visit: (el: HTMLElement, binding: Binding, key: string) => void): void {
    for (const binding of BINDINGS) {
        root.querySelectorAll<HTMLElement>(`[${binding.attribute}]`).forEach((el) => {
            const key = el.getAttribute(binding.attribute);
            if (key) visit(el, binding, key);
        });
    }
}

function applyTranslations(root: HTMLElement): void {
    forEachBinding(root, (el, { write }, key) => {
        const original = originals.get(key) ?? '';
        write(el, currentLocale === 'de' ? lookup(germanStrings, key) ?? original : original);
    });
}

function syncSwitcher(root: HTMLElement): void {
    root.querySelectorAll<HTMLElement>('[data-locale-option]').forEach((btn) => {
        const active = btn.dataset.localeOption === currentLocale;
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.classList.toggle('is-active', active);
    });
}

function render(): void {
    for (const scope of scopes) {
        scope.lang = currentLocale;
        applyTranslations(scope);
        syncSwitcher(scope);
    }
}

export function setLocale(locale: Locale): void {
    if (!isLocale(locale)) return;
    currentLocale = locale;
    try {
        localStorage.setItem(STORAGE_KEY, locale);
    } catch {
        // ignore
    }
    render();
}

/** Makes the portfolio and showcase overlays bilingual; the rest of the page stays English. */
export function initOverlayI18n(roots: (HTMLElement | null)[]): void {
    scopes = roots.filter((root) => root !== null);
    for (const root of scopes) {
        forEachBinding(root, (el, { read }, key) => originals.set(key, read(el)));

        root.querySelectorAll<HTMLElement>('[data-locale-option]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const next = btn.dataset.localeOption;
                if (isLocale(next)) setLocale(next);
            });
        });
    }

    currentLocale = detectLocale();
    render();
}
