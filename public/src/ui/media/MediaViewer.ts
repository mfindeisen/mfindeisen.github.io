import type { Place } from '../../data/places.js';
import type { Dialog } from './Dialog.js';
import { openAllPhotosGallery, openPlaceGallery, type GalleryState } from './galleryDialog.js';
import { openPhotoDialog } from './photoDialog.js';
import { openPhotosphereDialog } from './photosphereDialog.js';

interface MediaViewerHooks {
    /** The first dialog opens */
    onOpen: () => void;
    /** The visitor closed the last dialog */
    onClose: () => void;
}

/**
 * MediaViewer - Shows one photo, 360° view or gallery at a time and returns from a photo
 * to the gallery it was opened from
 */
export class MediaViewer {
    private dialog: Dialog | null = null;
    private returnFocus: HTMLElement | null = null;

    constructor(private hooks: MediaViewerHooks) {}

    openPhoto(place: Place, index: number, onClose = () => this.close(), initialFocus?: string) {
        const open = place.photos[index].isPhotosphere ? openPhotosphereDialog : openPhotoDialog;
        this.show(() => open({
            place,
            index,
            initialFocus,
            onClose,
            onSwitch: (next, focus) => this.openPhoto(place, next, onClose, focus)
        }));
    }

    openPlaceGallery(place: Place, state?: GalleryState) {
        this.show(() => openPlaceGallery(place, {
            state,
            onClose: () => this.close(),
            onPhoto: (_, index, current) => this.openPhoto(place, index, () => this.openPlaceGallery(place, current))
        }));
    }

    openAllPhotos(places: Place[], onGoToPlace: (place: Place) => void, state?: GalleryState) {
        this.show(() => openAllPhotosGallery({
            places,
            state,
            onClose: () => this.close(),
            onGoToPlace: (place) => {
                this.close();
                onGoToPlace(place);
            },
            onPhoto: (place, index, current) =>
                this.openPhoto(place, index, () => this.openAllPhotos(places, onGoToPlace, current))
        }));
    }

    close() {
        if (!this.dialog) return;
        const { returnFocus } = this;
        this.discard();
        this.hooks.onClose();
        if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    }

    /** Remove an open dialog without handing control back to the map */
    discard() {
        this.dialog?.destroy();
        this.dialog = null;
        this.returnFocus = null;
    }

    private show(open: () => Dialog) {
        if (this.dialog) {
            this.dialog.destroy();
        } else {
            this.returnFocus = document.activeElement as HTMLElement | null;
            this.hooks.onOpen();
        }
        this.dialog = open();
    }
}
