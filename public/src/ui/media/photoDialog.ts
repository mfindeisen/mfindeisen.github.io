import { t } from '../../i18n/i18n.js';
import { photoAlt } from '../../places/photos.js';
import { escapeHtml } from '../../utils/html.js';
import { getIcon } from '../../utils/Icons.js';
import { Dialog } from './Dialog.js';
import { navButtonsHtml, PhotoNavigation, type PhotoDialogOptions } from './photoNavigation.js';

/**
 * Full-size view of a regular photo
 */
export function openPhotoDialog(options: PhotoDialogOptions): Dialog {
    const { place } = options;

    const dialog: Dialog = new Dialog({
        className: 'photo-modal-overlay',
        label: place.name,
        initialFocus: options.initialFocus,
        onClose: options.onClose,
        onKeydown: (event) => navigation.handleKey(dialog, event),
        html: `
            <div class="photo-modal">
                <div class="photo-modal-header">
                    <h3>${escapeHtml(place.name)}</h3>
                    <div class="photo-counter" aria-live="polite"></div>
                    <button type="button" class="photo-modal-close icon-btn" data-dialog-close aria-label="${t('modal.close')}">${getIcon('XMark')}</button>
                </div>
                <div class="photo-modal-content">
                    <div class="photo-loading">
                        <div class="loading-spinner"></div>
                        <p></p>
                    </div>
                    <img class="photo-modal-image" alt="" hidden />
                    ${navButtonsHtml(place)}
                </div>
            </div>
        `
    });

    const image = dialog.element.querySelector<HTMLImageElement>('.photo-modal-image')!;
    const loading = dialog.element.querySelector<HTMLElement>('.photo-loading')!;
    const spinner = loading.querySelector<HTMLElement>('.loading-spinner')!;
    const message = loading.querySelector('p')!;

    const setState = (state: 'loading' | 'ready' | 'error') => {
        image.hidden = state !== 'ready';
        loading.hidden = state === 'ready';
        spinner.hidden = state === 'error';
        message.classList.toggle('is-error', state === 'error');
        message.textContent = t(state === 'error' ? 'modal.loadingError' : 'modal.loadingImage');
    };
    image.addEventListener('load', () => setState('ready'));
    image.addEventListener('error', () => setState('error'));

    const navigation = new PhotoNavigation(options, (index) => {
        setState('loading');
        image.alt = photoAlt(place, index);
        image.src = place.photos[index].src;
    });
    navigation.attach(dialog);
    return dialog;
}
