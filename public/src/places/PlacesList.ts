import type { Place, PlaceType } from '../data/places.js';
import { t } from '../i18n/i18n.js';
import { isSmallOrTouchScreen } from '../utils/device.js';
import { escapeHtml } from '../utils/html.js';
import { getIcon, type IconName } from '../utils/Icons.js';

const PLACE_TYPES: Record<PlaceType, { icon: IconName; label: string }> = {
    historic_site: { icon: 'Landmark', label: 'places.typeHistoric' },
    vacation: { icon: 'Palmtree', label: 'places.typeVacation' },
    work: { icon: 'Briefcase', label: 'places.typeWork' },
    nature: { icon: 'TreePine', label: 'places.typeNature' }
};

// How far the sheet header has to be dragged to open or close it
const EXPAND_DRAG_PX = 20;
const COLLAPSE_DRAG_PX = 50;

interface PlacesListOptions {
    onSelect: (place: Place) => void;
    onOpenGallery: () => void;
}

/**
 * PlacesList - Sidebar with all places; a bottom sheet on phones and touch screens
 */
export class PlacesList {
    readonly element: HTMLDivElement;
    readonly isMobile = isSmallOrTouchScreen();
    isCollapsed = this.isMobile;
    private isVisible = false;
    private visibilityTimer: ReturnType<typeof setTimeout> | undefined;
    private list: HTMLUListElement;
    private toggleButton: HTMLButtonElement;

    constructor(places: Place[], options: PlacesListOptions) {
        this.element = document.createElement('div');
        this.element.className = 'places-list-container';
        this.element.classList.toggle('mobile', this.isMobile);
        this.element.innerHTML = `
            <div class="places-list-header">
                <span class="places-list-title">${getIcon('MapPin')} ${t('places.myPlaces')}</span>
                <button type="button" class="places-list-gallery icon-btn" title="${t('places.openGallery')}" aria-label="${t('places.openGallery')}">
                    ${getIcon('Camera')}
                </button>
                <button type="button" class="places-list-toggle icon-btn" title="${t('places.toggleList')}" aria-label="${t('places.toggleList')}"></button>
            </div>
            <ul class="places-list">
                ${places.map((place) => this.itemHtml(place)).join('')}
            </ul>
        `;
        this.list = this.element.querySelector<HTMLUListElement>('.places-list')!;
        this.toggleButton = this.element.querySelector<HTMLButtonElement>('.places-list-toggle')!;

        this.list.addEventListener('click', (event) => {
            const item = (event.target as Element).closest<HTMLElement>('.place-item');
            const place = item && places.find(({ id }) => id === item.dataset.placeId);
            if (place) options.onSelect(place);
        });
        this.element.querySelector('.places-list-gallery')?.addEventListener('click', () => options.onOpenGallery());
        this.toggleButton.addEventListener('click', () => this.setCollapsed(!this.isCollapsed));

        if (this.isMobile) {
            this.setupSheetHeader();
            // Keep the back button clear of the collapsed sheet
            document.getElementById('back-to-beginning-btn')?.style.setProperty('bottom', '80px');
        }

        this.setCollapsed(this.isCollapsed);
        // Shown once the map is active
        this.element.style.display = 'none';
        document.body.appendChild(this.element);
    }

    setVisible(visible: boolean) {
        if (visible === this.isVisible) return;
        this.isVisible = visible;

        // A pending step of the opposite transition must not overrule this one
        clearTimeout(this.visibilityTimer);

        if (!this.isMobile) {
            this.element.style.display = visible ? '' : 'none';
        } else if (visible) {
            this.element.style.display = '';
            // The sheet needs one rendered frame with display set before it can slide in
            this.visibilityTimer = setTimeout(() => this.element.classList.add('visible'), 50);
        } else {
            this.element.classList.remove('visible');
            this.visibilityTimer = setTimeout(() => { this.element.style.display = 'none'; }, 300);
        }
    }

    setCollapsed(collapsed: boolean) {
        this.isCollapsed = collapsed;
        this.element.classList.toggle('collapsed', collapsed);
        // Collapsed items are out of sight, so they must not be reachable by keyboard either
        this.list.inert = collapsed;
        this.list.hidden = collapsed && !this.isMobile;
        this.toggleButton.setAttribute('aria-expanded', String(!collapsed));

        const icons: { expand: IconName; collapse: IconName } = this.isMobile
            ? { expand: 'ChevronUp', collapse: 'ChevronDown' }
            : { expand: 'Menu', collapse: 'ChevronUp' };
        this.toggleButton.innerHTML = getIcon(collapsed ? icons.expand : icons.collapse);
    }

    private itemHtml(place: Place): string {
        const type = PLACE_TYPES[place.type];
        return `
            <li>
                <button type="button" class="place-item" data-place-id="${escapeHtml(place.id)}">
                    <span class="place-item-content">
                        <span class="place-name">${escapeHtml(place.name)}</span>
                        <span class="place-date">${escapeHtml(place.visitDate)}</span>
                        <span class="place-type">${getIcon(type.icon)} ${t(type.label)}</span>
                    </span>
                    <span class="place-fly-button">${getIcon('Plane')}</span>
                </button>
            </li>
        `;
    }

    /**
     * The sheet opens and closes by tapping or dragging its header
     */
    private setupSheetHeader() {
        const header = this.element.querySelector<HTMLElement>('.places-list-header')!;
        let startY: number | null = null;
        let dragged = false;

        header.addEventListener('pointerdown', (event) => {
            dragged = false;
            if ((event.target as Element).closest('button')) return;
            startY = event.clientY;
            header.setPointerCapture(event.pointerId);
        });

        header.addEventListener('pointermove', (event) => {
            if (startY === null) return;
            const distance = event.clientY - startY;
            const crossed = this.isCollapsed ? distance < -EXPAND_DRAG_PX : distance > COLLAPSE_DRAG_PX;
            if (!crossed) return;
            startY = null;
            dragged = true;
            this.setCollapsed(!this.isCollapsed);
        });

        const release = () => { startY = null; };
        header.addEventListener('pointerup', release);
        header.addEventListener('pointercancel', release);

        header.addEventListener('click', (event) => {
            // The toggle has already swapped its icon by now, so the clicked icon is no longer
            // inside the button; the path still knows where the click came from
            const onButton = event.composedPath().some((node) => node instanceof HTMLButtonElement);
            if (dragged || onButton) return;
            this.setCollapsed(!this.isCollapsed);
        });
    }
}
