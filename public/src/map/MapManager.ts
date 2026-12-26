import maplibregl, { type Map as MapLibreMap } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { CoronaCompare } from './CoronaCompare.js';
import { MAP_START_ZOOM } from './handoff.js';
import { setMapInteractions } from './interactions.js';

/** The unfolded globe is an equirectangular projection centred on 0°/0° */
const START_VIEW = { center: [0, 0] as [number, number], zoom: MAP_START_ZOOM };

/**
 * MapManager - Handles MapTiler map initialization and camera
 */
export class MapManager {
    map: MapLibreMap | null = null;
    corona: CoronaCompare | null = null;
    isInitialized = false;
    isPrefetching = false;

    /**
     * Create the map. Resolves as soon as the style is loaded: single tiles that are slow or
     * fail must not keep the rest of the map, the places and the 1968 layer from working.
     */
    init(containerId: string, styleUrl: string, apiKey: string): Promise<MapLibreMap> {
        // A previous attempt may have failed half way
        this.map?.remove();
        this.isInitialized = false;

        return new Promise((resolve, reject) => {
            const map = new maplibregl.Map({
                container: containerId,
                style: `${styleUrl}?key=${apiKey}`,
                ...START_VIEW,
                // The footer is hidden on the map, so the legal pages stay reachable here
                attributionControl: {
                    customAttribution: '<a href="/impressum.html">Impressum</a> | <a href="/datenschutz.html">Datenschutz</a>'
                },
                interactive: true
            });
            this.map = map;
            setMapInteractions(map, false);
            map.dragRotate.disable();

            map.once('style.load', () => {
                // The semi-transparent white road overlay washes out dense city imagery
                if (map.getLayer('Road')) {
                    map.setLayoutProperty('Road', 'visibility', 'none');
                }
                this.corona = new CoronaCompare(map);
                this.isInitialized = true;
                resolve(map);
            });

            map.on('error', ({ error }) => {
                if (this.isInitialized) {
                    console.warn('Map resource failed to load:', error);
                } else {
                    reject(error);
                }
            });
        });
    }

    setInteractions(enabled: boolean) {
        if (this.map) setMapInteractions(this.map, enabled);
    }

    /**
     * Load the tiles around a destination while the map is still invisible, so a later flyTo
     * does not have to wait for them. Zoom levels should be ascending so the final view stays
     * the most recently used in the tile cache.
     */
    async prefetchArea(center: [number, number], zooms: number[], stepTimeout = 5000) {
        const map = this.map;
        if (!map || this.isPrefetching) return;

        this.isPrefetching = true;
        for (const zoom of zooms) {
            if (!this.isPrefetching) return;
            map.jumpTo({ center, zoom });
            await this.waitForIdle(map, stepTimeout);
        }
        this.cancelPrefetch();
    }

    /**
     * Stop a running prefetch and put the camera back to the start position right away
     */
    cancelPrefetch() {
        if (!this.isPrefetching) return;
        this.isPrefetching = false;
        this.map?.jumpTo(START_VIEW);
    }

    private waitForIdle(map: MapLibreMap, timeout: number) {
        return new Promise<void>((resolve) => {
            const done = () => {
                clearTimeout(timer);
                map.off('idle', done);
                resolve();
            };
            const timer = setTimeout(done, timeout);
            map.once('idle', done);
        });
    }

    /**
     * Fly to a position. Resolves when the camera stops, also if the flight is cut short.
     */
    flyTo(center: [number, number], zoom: number, duration: number) {
        const map = this.map;
        if (!map) return Promise.reject(new Error('Map not initialized'));

        this.cancelPrefetch();

        return new Promise<void>((resolve) => {
            map.once('moveend', () => resolve());
            map.flyTo({ center, zoom, duration, essential: true });
        });
    }

    /**
     * Reset map to original state
     */
    reset() {
        if (!this.map) return;

        this.cancelPrefetch();

        // Stopping fires moveend, so a pending flyTo() promise resolves here
        this.map.stop();
        this.map.jumpTo(START_VIEW);
        this.setInteractions(false);
    }

    isMapInitialized() {
        return this.isInitialized;
    }
}
