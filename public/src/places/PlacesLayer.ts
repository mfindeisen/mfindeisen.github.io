import maplibregl, { type GeoJSONSource, type Map as MapLibreMap, type MapLayerMouseEvent, type Marker } from 'maplibre-gl';
import type { Place } from '../data/places.js';

const SOURCE = 'places';
const CLUSTERS = 'places-clusters';
const CLUSTER_COUNT = 'places-cluster-count';

/**
 * PlacesLayer - Places on the map: circles for clusters, classic pins for single places
 */
export class PlacesLayer {
    private pins = new Map<string, Marker>();
    private isAdded = false;

    constructor(
        private map: MapLibreMap,
        private places: Place[],
        private onSelect: (place: Place) => void
    ) {}

    add() {
        if (this.isAdded) return;
        this.isAdded = true;

        const { map } = this;
        const accent = this.accentColor();

        map.addSource(SOURCE, {
            type: 'geojson',
            data: {
                type: 'FeatureCollection',
                features: this.places.map(({ id, name, coordinates }) => ({
                    type: 'Feature',
                    geometry: { type: 'Point', coordinates },
                    properties: { id, name },
                })),
            },
            cluster: true,
            clusterMaxZoom: 14,
            clusterRadius: 56,
        });

        map.addLayer({
            id: CLUSTERS,
            type: 'circle',
            source: SOURCE,
            filter: ['has', 'point_count'],
            paint: {
                'circle-color': accent,
                'circle-radius': ['step', ['get', 'point_count'], 16, 5, 20, 15, 26],
                'circle-stroke-width': 2,
                'circle-stroke-color': '#ffffff',
                'circle-opacity': 0.92,
            },
        });

        map.addLayer({
            id: CLUSTER_COUNT,
            type: 'symbol',
            source: SOURCE,
            filter: ['has', 'point_count'],
            layout: {
                'text-field': ['get', 'point_count_abbreviated'],
                'text-font': this.styleFont(),
                'text-size': 13,
                'text-allow-overlap': true,
            },
            paint: { 'text-color': '#ffffff' },
        });

        map.on('click', CLUSTERS, this.expandCluster);
        map.on('mouseenter', CLUSTERS, this.showPointer);
        map.on('mouseleave', CLUSTERS, this.hidePointer);
        map.on('render', this.updatePins);
    }

    remove() {
        if (!this.isAdded) return;
        this.isAdded = false;

        const { map } = this;
        map.off('click', CLUSTERS, this.expandCluster);
        map.off('mouseenter', CLUSTERS, this.showPointer);
        map.off('mouseleave', CLUSTERS, this.hidePointer);
        map.off('render', this.updatePins);

        this.pins.forEach((pin) => pin.remove());
        this.pins.clear();
        map.removeLayer(CLUSTER_COUNT);
        map.removeLayer(CLUSTERS);
        map.removeSource(SOURCE);
    }

    private accentColor() {
        return getComputedStyle(document.documentElement).getPropertyValue('--accent-strong').trim() || '#2f8cf5';
    }

    /** A font the map style already uses, because its glyph server may not offer others */
    private styleFont(): string[] {
        for (const layer of this.map.getStyle().layers) {
            const font = layer.type === 'symbol' ? layer.layout?.['text-font'] : undefined;
            if (Array.isArray(font) && font.every((name) => typeof name === 'string')) return font as string[];
        }
        return ['Open Sans Regular', 'Arial Unicode MS Regular'];
    }

    private showPointer = () => { this.map.getCanvas().style.cursor = 'pointer'; };
    private hidePointer = () => { this.map.getCanvas().style.cursor = ''; };

    private expandCluster = async (event: MapLayerMouseEvent) => {
        const feature = event.features?.[0];
        if (feature?.geometry.type !== 'Point') return;
        const [lng, lat] = feature.geometry.coordinates;
        const source = this.map.getSource<GeoJSONSource>(SOURCE);
        const zoom = await source?.getClusterExpansionZoom(feature.properties.cluster_id).catch(() => undefined);
        if (zoom !== undefined) this.map.easeTo({ center: [lng, lat], zoom });
    };

    /**
     * Keep HTML pins in sync with unclustered features.
     * Runs on every render so pins appear/disappear while zooming into a cluster.
     */
    private updatePins = () => {
        if (!this.map.getSource(SOURCE) || !this.map.isSourceLoaded(SOURCE)) return;

        const features = this.map.querySourceFeatures(SOURCE, { filter: ['!', ['has', 'point_count']] });
        const visible = new Set(features.map((feature) => feature.properties.id as string));

        for (const place of this.places) {
            if (visible.has(place.id) && !this.pins.has(place.id)) {
                this.pins.set(place.id, this.createPin(place));
            }
        }
        for (const [id, pin] of this.pins) {
            if (visible.has(id)) continue;
            pin.remove();
            this.pins.delete(id);
        }
    };

    private createPin(place: Place): Marker {
        const pin = new maplibregl.Marker({ color: this.accentColor() }).setLngLat(place.coordinates).addTo(this.map);
        const element = pin.getElement();
        element.style.cursor = 'pointer';
        element.setAttribute('role', 'button');
        element.setAttribute('aria-label', place.name);
        element.tabIndex = 0;

        element.addEventListener('click', (event) => {
            event.stopPropagation();
            this.onSelect(place);
        });
        element.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            event.stopPropagation();
            this.onSelect(place);
        });
        return pin;
    }
}
