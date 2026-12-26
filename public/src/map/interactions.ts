import type { Map as MapLibreMap } from 'maplibre-gl';

/**
 * Turn all user control of the map camera on or off. Rotation by dragging stays off,
 * because the 1968 comparison and the places list assume north is up.
 */
export function setMapInteractions(map: MapLibreMap, enabled: boolean) {
    const handlers = [
        map.boxZoom,
        map.doubleClickZoom,
        map.dragPan,
        map.keyboard,
        map.scrollZoom,
        map.touchZoomRotate
    ];
    for (const handler of handlers) {
        if (enabled) handler.enable();
        else handler.disable();
    }
    map.getCanvas().style.cursor = enabled ? '' : 'default';
}
