import type { Photo, Place } from '../data/places.js';
import { t } from '../i18n/i18n.js';
import { escapeHtml } from '../utils/html.js';
import { getIcon } from '../utils/Icons.js';

/** Sizes written by scripts/build-photos.mjs */
type ThumbnailSize = 'preview' | 'gallery' | 'medium';

function thumbnailPath(photo: Photo, size: ThumbnailSize): string {
    const stem = photo.src.split('/').pop()!.replace(/\.[^/.]+$/, '');
    return `textures/photos/thumbnails/${stem}_${size}.webp`;
}

export function photoAlt(place: Place, index: number): string {
    return place.photos[index].caption || t('places.photoAltN', { name: place.name, n: index + 1 });
}

/** Small tile in the map popup */
export function previewTileHtml(place: Place, index: number): string {
    const photo = place.photos[index];
    return `
        <button type="button" class="photo-preview" data-index="${index}">
            <img src="${thumbnailPath(photo, 'preview')}" alt="${escapeHtml(photoAlt(place, index))}" class="preview-thumbnail" loading="lazy" />
            <span class="preview-overlay">
                <span class="preview-icon">${getIcon(photo.isPhotosphere ? 'Globe' : 'Camera')}</span>
            </span>
        </button>
    `;
}

/** Tile in the photo galleries */
export function galleryTileHtml(place: Place, index: number): string {
    const photo = place.photos[index];
    return `
        <button type="button" class="gallery-photo-item" data-place-id="${escapeHtml(place.id)}" data-index="${index}">
            <img src="${thumbnailPath(photo, 'gallery')}"
                srcset="${thumbnailPath(photo, 'gallery')} 200w, ${thumbnailPath(photo, 'medium')} 400w"
                sizes="(max-width: 768px) 30vw, 180px"
                alt="${escapeHtml(photoAlt(place, index))}" class="gallery-thumbnail" loading="lazy" />
            <span class="gallery-photo-overlay">
                <span class="gallery-photo-icon">${getIcon(photo.isPhotosphere ? 'Globe' : 'Camera')}</span>
                ${photo.caption ? `<span class="gallery-photo-caption">${escapeHtml(photo.caption)}</span>` : ''}
            </span>
        </button>
    `;
}
