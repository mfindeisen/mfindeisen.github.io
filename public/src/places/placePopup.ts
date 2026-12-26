import maplibregl, { type Popup } from 'maplibre-gl';
import type { Place } from '../data/places.js';
import { t } from '../i18n/i18n.js';
import { escapeHtml } from '../utils/html.js';
import { getIcon } from '../utils/Icons.js';
import { previewTileHtml } from './photos.js';

const TILES = 3;

interface PlacePopupOptions {
    onPhoto: (index: number) => void;
    onGallery: () => void;
}

function photosHtml(place: Place): string {
    const count = place.photos.length;
    if (count === 0) return '';

    // The last tile makes room for "+N" when not all photos fit
    const previews = count > TILES ? TILES - 1 : count;
    return `
        <div class="popup-photos">
            <div class="photo-preview-grid">
                ${place.photos.slice(0, previews).map((_, index) => previewTileHtml(place, index)).join('')}
                ${count > previews ? `<button type="button" class="more-photos-indicator" aria-label="${t('places.showAll')}">+${count - previews}</button>` : ''}
            </div>
            <div class="photo-actions">
                <button type="button" class="btn btn-primary btn-sm view-all-photos-btn">
                    ${getIcon('Camera')} ${t(count === 1 ? 'places.viewAllOne' : 'places.viewAllMany', { count })}
                </button>
            </div>
        </div>
    `;
}

/**
 * Popup with the details and first photos of a place
 */
export function createPlacePopup(place: Place, options: PlacePopupOptions): Popup {
    const content = document.createElement('div');
    content.className = 'place-popup';
    content.innerHTML = `
        <h3 class="popup-title">${escapeHtml(place.name)}</h3>
        ${place.description ? `<p class="popup-description">${escapeHtml(place.description)}</p>` : ''}
        <p class="popup-date">${escapeHtml(t('places.visitDate', { date: place.visitDate }))}</p>
        ${photosHtml(place)}
    `;

    content.addEventListener('click', (event) => {
        const target = event.target as Element;
        const preview = target.closest<HTMLElement>('.photo-preview');
        if (preview) options.onPhoto(Number(preview.dataset.index));
        else if (target.closest('.view-all-photos-btn, .more-photos-indicator')) options.onGallery();
    });

    return new maplibregl.Popup({
        offset: 25,
        closeButton: true,
        closeOnClick: false,
        className: 'custom-popup',
        maxWidth: '280px'
    }).setDOMContent(content);
}
