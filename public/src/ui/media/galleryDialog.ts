import type { Photo, Place } from '../../data/places.js';
import { t } from '../../i18n/i18n.js';
import { galleryTileHtml } from '../../places/photos.js';
import { escapeHtml } from '../../utils/html.js';
import { getIcon } from '../../utils/Icons.js';
import { Dialog } from './Dialog.js';

const FILTERS = {
    all: { label: 'modal.filterAll', matches: () => true },
    photos: { label: 'modal.filterPhotos', matches: (photo: Photo) => !photo.isPhotosphere },
    // Not '360': number-like keys always come first in an object
    spheres: { label: 'modal.filter360', matches: (photo: Photo) => photo.isPhotosphere }
};
type Filter = keyof typeof FILTERS;

/** What a gallery looked like when a photo was opened from it, so it can be restored */
export interface GalleryState {
    scrollTop: number;
    filter: Filter;
    focus: string;
}

interface GalleryOptions {
    places: Place[];
    state?: GalleryState;
    onClose: () => void;
    onPhoto: (place: Place, index: number, state: GalleryState) => void;
}

function openGallery(
    options: GalleryOptions,
    config: { title: string; modalClass: string; filterable: boolean; contentHtml: (filter: Filter) => string }
): Dialog {
    let filter: Filter = options.state?.filter ?? 'all';

    const filterHtml = `
        <div class="gallery-filter" role="group" aria-label="${escapeHtml(config.title)}">
            ${Object.entries(FILTERS).map(([id, { label }]) => `
                <button type="button" class="gallery-filter-btn" data-filter="${id}">${t(label)}</button>
            `).join('')}
        </div>
    `;

    const dialog = new Dialog({
        className: 'photo-gallery-modal-overlay',
        label: config.title,
        onClose: options.onClose,
        html: `
            <div class="photo-gallery-modal ${config.modalClass}">
                <div class="photo-gallery-header">
                    <h3>${escapeHtml(config.title)}</h3>
                    ${config.filterable ? filterHtml : ''}
                    <button type="button" class="photo-gallery-close icon-btn" data-dialog-close aria-label="${t('modal.close')}">${getIcon('XMark')}</button>
                </div>
                <div class="photo-gallery-content"></div>
            </div>
        `
    });

    const content = dialog.element.querySelector<HTMLElement>('.photo-gallery-content')!;
    const filterButtons = dialog.element.querySelectorAll<HTMLButtonElement>('.gallery-filter-btn');

    const render = () => {
        content.innerHTML = config.contentHtml(filter) || `<p class="gallery-empty">${t('modal.galleryEmpty')}</p>`;
        filterButtons.forEach((button) => {
            const active = button.dataset.filter === filter;
            button.classList.toggle('is-active', active);
            button.setAttribute('aria-pressed', String(active));
        });
    };

    filterButtons.forEach((button) => {
        button.addEventListener('click', () => {
            filter = button.dataset.filter as Filter;
            render();
            content.scrollTop = 0;
        });
    });

    content.addEventListener('click', (event) => {
        const tile = (event.target as Element).closest<HTMLElement>('.gallery-photo-item');
        const place = tile && options.places.find(({ id }) => id === tile.dataset.placeId);
        if (!tile || !place) return;

        options.onPhoto(place, Number(tile.dataset.index), {
            scrollTop: content.scrollTop,
            filter,
            focus: `.gallery-photo-item[data-place-id="${CSS.escape(place.id)}"][data-index="${tile.dataset.index}"]`
        });
    });

    render();
    if (options.state) {
        content.scrollTop = options.state.scrollTop;
        dialog.focus(options.state.focus);
    }
    return dialog;
}

/**
 * All photos of one place
 */
export function openPlaceGallery(place: Place, options: Omit<GalleryOptions, 'places'>): Dialog {
    return openGallery({ ...options, places: [place] }, {
        title: t('modal.gallery', { name: place.name }),
        modalClass: '',
        filterable: false,
        contentHtml: () => `<div class="photo-grid">${place.photos.map((_, index) => galleryTileHtml(place, index)).join('')}</div>`
    });
}

/**
 * All photos of every place, grouped by place and optionally filtered
 */
export function openAllPhotosGallery(options: GalleryOptions & { onGoToPlace: (place: Place) => void }): Dialog {
    const sectionHtml = (place: Place, filter: Filter) => {
        const tiles = place.photos.flatMap((photo, index) =>
            FILTERS[filter].matches(photo) ? [galleryTileHtml(place, index)] : []);
        if (tiles.length === 0) return '';

        return `
            <section class="gallery-place-section">
                <div class="gallery-place-header">
                    <div class="gallery-place-meta">
                        <h4 class="gallery-place-name">${escapeHtml(place.name)}</h4>
                        <p class="gallery-place-date">${escapeHtml(place.visitDate)}</p>
                    </div>
                    <button type="button" class="gallery-go-to-place" data-place-id="${escapeHtml(place.id)}">
                        ${getIcon('MapPin')} ${t('modal.goToPlace')}
                    </button>
                </div>
                <div class="photo-grid">${tiles.join('')}</div>
            </section>
        `;
    };

    const dialog = openGallery(options, {
        title: t('modal.allPhotos'),
        modalClass: 'photo-gallery-modal--global',
        filterable: true,
        contentHtml: (filter) => options.places.map((place) => sectionHtml(place, filter)).join('')
    });

    dialog.element.addEventListener('click', (event) => {
        const button = (event.target as Element).closest<HTMLElement>('.gallery-go-to-place');
        const place = button && options.places.find(({ id }) => id === button.dataset.placeId);
        if (place) options.onGoToPlace(place);
    });
    return dialog;
}
