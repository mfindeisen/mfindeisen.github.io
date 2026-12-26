import type { CustomLayerInterface, Map as MapLibreMap } from 'maplibre-gl';

/** Erbil and the ground just outside the 1968 city, matching scripts/build-corona-tiles.py. */
const CORONA_BOUNDS: [number, number, number, number] = [43.935, 36.125, 44.085, 36.260];

/**
 * CoronaCompare - August 1968 Corona photograph with a draggable before/after divider
 */
export class CoronaCompare {
    active = false;
    /** Fraction of the map width, from the left, that shows August 1968. */
    split = 0.5;
    private root: HTMLElement | null = null;

    constructor(private map: MapLibreMap) {
        this.addLayers();
    }

    /**
     * Drawn under the labels and clipped by the compare slider
     */
    private addLayers() {
        const map = this.map;
        map.addSource('corona-1968', {
            type: 'raster',
            tiles: [`${window.location.origin}/textures/corona/{z}/{x}/{y}.webp`],
            tileSize: 256,
            minzoom: 12,
            maxzoom: 16,
            bounds: CORONA_BOUNDS,
            attribution: 'Corona 7 Aug 1968: CAST, University of Arkansas / USGS',
        });

        const beforeId = map.getStyle().layers.find((layer) => layer.type === 'symbol')?.id;

        // The clip layer scissors the photograph to the left of the divider.
        // The unclip layer turns the scissor off again so labels and markers stay whole.
        map.addLayer(this.unclipLayer(), beforeId);
        map.addLayer(
            {
                id: 'corona-1968',
                type: 'raster',
                source: 'corona-1968',
                layout: { visibility: 'none' },
                paint: {
                    'raster-opacity': 1,
                    'raster-fade-duration': 0,
                },
            },
            'corona-unclip'
        );
        map.addLayer(this.clipLayer(), 'corona-1968');
    }

    private clipLayer(): CustomLayerInterface {
        return {
            id: 'corona-clip',
            type: 'custom',
            renderingMode: '2d',
            render: (gl) => {
                if (!this.active) {
                    gl.disable(gl.SCISSOR_TEST);
                    return;
                }
                const width = Math.round(this.split * gl.drawingBufferWidth);
                gl.enable(gl.SCISSOR_TEST);
                gl.scissor(0, 0, Math.max(0, width), gl.drawingBufferHeight);
            },
        };
    }

    private unclipLayer(): CustomLayerInterface {
        return {
            id: 'corona-unclip',
            type: 'custom',
            renderingMode: '2d',
            render: (gl) => {
                gl.disable(gl.SCISSOR_TEST);
            },
        };
    }

    /**
     * Wire the draggable divider. The left side is 1968, the right side is the current map.
     */
    attach(root: HTMLElement) {
        this.root = root;
        const hit = root.querySelector<HTMLElement>('.corona-compare-hit');
        if (!hit) return;

        const apply = (fraction: number) => {
            this.split = Math.min(1, Math.max(0, fraction));
            root.style.setProperty('--split', `${this.split * 100}%`);
            this.placeLabels(root);
            hit.setAttribute('aria-valuenow', String(Math.round(this.split * 100)));
            hit.setAttribute('aria-valuetext', `${Math.round(this.split * 100)}% 1968`);
            this.map.triggerRepaint();
        };

        hit.addEventListener('pointerdown', (event) => {
            hit.setPointerCapture(event.pointerId);
            apply(this.fractionAt(root, event.clientX));
        });
        hit.addEventListener('pointermove', (event) => {
            if (!hit.hasPointerCapture(event.pointerId)) return;
            apply(this.fractionAt(root, event.clientX));
        });
        hit.addEventListener('keydown', (event) => {
            const step = event.shiftKey ? 0.1 : 0.02;
            if (event.key === 'ArrowLeft') apply(this.split - step);
            else if (event.key === 'ArrowRight') apply(this.split + step);
            else if (event.key === 'Home') apply(0);
            else if (event.key === 'End') apply(1);
            else return;
            event.preventDefault();
        });
        window.addEventListener('resize', () => {
            if (this.active) this.placeLabels(root);
        });

        apply(this.split);
    }

    /**
     * Keep the 1968 / Today labels on the divider, and beside the places list when that panel covers them.
     */
    private placeLabels(root: HTMLElement) {
        const labels = root.querySelector<HTMLElement>('.corona-compare-labels');
        const rootRect = root.getBoundingClientRect();
        if (!labels || rootRect.width <= 0) return;

        const list = document.querySelector<HTMLElement>('.places-list-container');
        let clearLeft = 8;
        if (list) {
            const listRect = list.getBoundingClientRect();
            const labelY = rootRect.top + rootRect.height / 2 - 52;
            const sidePanel = listRect.width < rootRect.width * 0.9;
            const coversLabel = labelY >= listRect.top && labelY <= listRect.bottom;
            if (sidePanel && coversLabel) clearLeft = Math.max(8, listRect.right - rootRect.left + 8);
        }

        const half = labels.offsetWidth / 2;
        const splitPx = this.split * rootRect.width;
        const center = Math.min(rootRect.width - 8 - half, Math.max(clearLeft + half, splitPx));
        root.style.setProperty('--label-x', `${center}px`);
    }

    private fractionAt(root: HTMLElement, clientX: number) {
        const rect = root.getBoundingClientRect();
        if (rect.width <= 0) return this.split;
        return (clientX - rect.left) / rect.width;
    }

    /**
     * Open or close the before/after slider
     */
    setActive(active: boolean) {
        this.active = active;
        this.map.setLayoutProperty('corona-1968', 'visibility', active ? 'visible' : 'none');
        this.map.triggerRepaint();
        this.root?.classList.toggle('is-open', active);
        if (active && this.root) this.placeLabels(this.root);
    }
}
