import type { Viewer } from '@photo-sphere-viewer/core';
import type { PanoData } from '../../data/places.js';
import { t } from '../../i18n/i18n.js';
import { escapeHtml } from '../../utils/html.js';
import { getIcon } from '../../utils/Icons.js';
import { Dialog } from './Dialog.js';
import { navButtonsHtml, PhotoNavigation, type PhotoDialogOptions } from './photoNavigation.js';

/**
 * Point the viewer at the middle of a cropped panorama.
 * Uses yaw/pitch ratios (same mapping as Photo Sphere Viewer's textureCoordsToSphericalCoords)
 * so the aim stays correct after the WebP resize scales the image.
 */
function cropCenter(panoData: PanoData) {
    const relativeX = ((panoData.croppedX + panoData.croppedWidth / 2) / panoData.fullWidth) * Math.PI * 2;
    const relativeY = ((panoData.croppedY + panoData.croppedHeight / 2) / panoData.fullHeight) * Math.PI;
    return {
        yaw: relativeX >= Math.PI ? relativeX - Math.PI : relativeX + Math.PI,
        pitch: Math.PI / 2 - relativeY,
    };
}

async function createViewer(container: HTMLElement, isWanted: () => boolean): Promise<Viewer | null> {
    const [{ Viewer }] = await Promise.all([
        import('@photo-sphere-viewer/core'),
        import('@photo-sphere-viewer/core/index.css')
    ]);
    // The dialog may have been closed while the library was loading
    if (!isWanted()) return null;

    // Created without a panorama, because a failure of the first one could not be caught here
    return new Viewer({
        container,
        navbar: ['zoom', 'fullscreen', 'caption'],
        defaultZoomLvl: 0,
        minFov: 30,
        maxFov: 90
    });
}

/**
 * Interactive 360° view of a photosphere
 */
export function openPhotosphereDialog(options: PhotoDialogOptions): Dialog {
    const { place } = options;
    let viewer: Promise<Viewer | null> | null = null;

    const dialog: Dialog = new Dialog({
        className: 'photosphere-modal-overlay',
        label: t('modal.view360', { name: place.name }),
        initialFocus: options.initialFocus,
        onClose: options.onClose,
        onKeydown: (event) => navigation.handleKey(dialog, event),
        onDestroy: () => {
            viewer?.then((instance) => instance?.destroy()).catch(() => {});
        },
        html: `
            <div class="photosphere-modal">
                <div class="photosphere-modal-header">
                    <h3>${escapeHtml(t('modal.view360', { name: place.name }))}</h3>
                    <div class="photosphere-controls">
                        <div class="photo-counter" aria-live="polite"></div>
                        <button type="button" class="photosphere-fullscreen icon-btn" title="${t('modal.fullscreen')}" aria-label="${t('modal.fullscreen')}">${getIcon('Maximize')}</button>
                        <button type="button" class="photosphere-close icon-btn" data-dialog-close aria-label="${t('modal.close')}">${getIcon('XMark')}</button>
                    </div>
                </div>
                <div class="photosphere-container">
                    <div id="photosphere-canvas"></div>
                    <div class="photosphere-loading" role="status"></div>
                    <div class="photosphere-instructions">
                        <p>${getIcon('Mouse')} ${t('modal.dragHint')}</p>
                    </div>
                    ${navButtonsHtml(place)}
                </div>
            </div>
        `
    });

    const container = dialog.element.querySelector<HTMLElement>('#photosphere-canvas')!;
    const status = dialog.element.querySelector<HTMLElement>('.photosphere-loading')!;

    const setState = (state: 'loading' | 'ready' | 'error') => {
        status.hidden = state === 'ready';
        status.classList.toggle('is-error', state === 'error');
        status.textContent = t(state === 'error' ? 'modal.loading360Error' : 'modal.loading360');
    };

    const navigation = new PhotoNavigation(options, async (index) => {
        const isCurrent = () => dialog.isOpen && navigation.index === index;
        setState('loading');
        try {
            viewer ??= createViewer(container, () => dialog.isOpen);
            const instance = await viewer;
            if (!instance || !isCurrent()) return;

            const { src, panoData } = place.photos[index];
            await instance.setPanorama(src, {
                caption: place.name,
                panoData,
                ...(panoData ? { position: cropCenter(panoData) } : {}),
            });
            if (isCurrent()) setState('ready');
        } catch (error) {
            console.error('Error loading 360° photo:', error);
            if (isCurrent()) setState('error');
        }
    });

    dialog.element.querySelector('.photosphere-fullscreen')?.addEventListener('click', () => {
        viewer?.then((instance) => instance?.toggleFullscreen()).catch(() => {});
    });

    navigation.attach(dialog);
    return dialog;
}
