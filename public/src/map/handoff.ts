import { isSmallOrTouchScreen } from '../utils/device.js';

/** Zoom of the map when it takes over from the unfolded globe */
export const MAP_START_ZOOM = 4.21;

/**
 * Scroll progress at which the map starts fading in over the 3D scene.
 * Kept apart from MapManager so the 3D scene does not pull in MapLibre.
 */
export function mapHandoffProgress(): number {
    return isSmallOrTouchScreen() ? 0.90 : 0.968;
}
