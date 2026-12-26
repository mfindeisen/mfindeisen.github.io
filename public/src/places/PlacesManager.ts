import type { Map as MapLibreMap, Popup } from 'maplibre-gl';
import { places, type Place } from '../data/places.js';
import { setMapInteractions } from '../map/interactions.js';
import { MediaViewer } from '../ui/media/MediaViewer.js';
import { prefersReducedMotion } from '../utils/motion.js';
import { createPlacePopup } from './placePopup.js';
import { PlacesLayer } from './PlacesLayer.js';
import { PlacesList } from './PlacesList.js';

const PLACE_ZOOM = 13;

/**
 * PlacesManager - Connects the places list, the pins on the map, the popups and the photo viewer
 */
export class PlacesManager {
    list: PlacesList;
    layer: PlacesLayer;
    viewer: MediaViewer;
    popup: Popup | null = null;
    // Bumped on every flight and reset, so an abandoned flight does not open its popup
    private flightToken = 0;

    constructor(private map: MapLibreMap) {
        this.viewer = new MediaViewer({
            onOpen: () => setMapInteractions(map, false),
            onClose: () => setMapInteractions(map, true)
        });
        this.layer = new PlacesLayer(map, places, (place) => this.openPopup(place));
        this.list = new PlacesList(places, {
            onSelect: (place) => this.flyToPlace(place),
            onOpenGallery: () => this.viewer.openAllPhotos(places, (place) => this.flyToPlace(place))
        });
    }

    addMarkers() {
        this.layer.add();
    }

    setListVisible(visible: boolean) {
        this.list.setVisible(visible);
    }

    /**
     * Fly to a place and open its popup on arrival
     */
    flyToPlace(place: Place) {
        const token = ++this.flightToken;
        const camera = { center: place.coordinates, zoom: PLACE_ZOOM };

        if (prefersReducedMotion()) {
            this.map.jumpTo(camera);
            this.openPopup(place);
            return;
        }

        this.map.flyTo({ ...camera, duration: 2000, essential: true });
        this.map.once('moveend', () => {
            if (token === this.flightToken) this.openPopup(place);
        });
    }

    openPopup(place: Place) {
        this.popup?.remove();
        this.popup = createPlacePopup(place, {
            onPhoto: (index) => this.viewer.openPhoto(place, index),
            onGallery: () => this.viewer.openPlaceGallery(place)
        }).setLngLat(place.coordinates).addTo(this.map);
        this.keepPopupInView(this.popup);
    }

    /**
     * Remove everything the places put on the page. The map is being reset as well,
     * so its interactions stay off.
     */
    reset() {
        this.flightToken++;
        this.popup?.remove();
        this.popup = null;
        this.viewer.discard();
        this.layer.remove();
    }

    /**
     * Pan the map so the popup is not hidden behind overlaid UI
     */
    private keepPopupInView(popup: Popup) {
        requestAnimationFrame(() => {
            if (!popup.isOpen()) return;

            const rect = popup.getElement().getBoundingClientRect();
            const area = this.freeMapArea();
            let dx = 0;
            let dy = 0;

            if (rect.left < area.left) dx = rect.left - area.left;
            else if (rect.right > area.right) dx = rect.right - area.right;

            if (rect.top < area.top) dy = rect.top - area.top;
            else if (rect.bottom > area.bottom) dy = Math.min(rect.bottom - area.bottom, rect.top - area.top);

            if (dx || dy) this.map.panBy([dx, dy], { duration: prefersReducedMotion() ? 0 : 500 });
        });
    }

    /**
     * Viewport area that is not covered by the places list, the toolbar or the bottom button
     */
    private freeMapArea() {
        const margin = 16;
        const area = {
            top: 80,
            left: margin,
            right: window.innerWidth - margin,
            bottom: window.innerHeight - 90
        };

        const { element, isMobile } = this.list;
        if (element.style.display !== 'none') {
            const rect = element.getBoundingClientRect();
            if (isMobile) area.bottom = Math.min(area.bottom, rect.top - margin);
            else area.left = Math.max(area.left, rect.right + margin);
        }
        return area;
    }
}
