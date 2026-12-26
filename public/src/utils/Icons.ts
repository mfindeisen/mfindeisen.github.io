import arrowsPointingOut from 'heroicons/24/outline/arrows-pointing-out.svg?raw';
import cursorArrowRays from 'heroicons/24/outline/cursor-arrow-rays.svg?raw';
import globeAlt from 'heroicons/24/outline/globe-alt.svg?raw';
import camera from 'heroicons/24/outline/camera.svg?raw';
import mapPin from 'heroicons/24/outline/map-pin.svg?raw';
import paperAirplane from 'heroicons/24/outline/paper-airplane.svg?raw';
import buildingLibrary from 'heroicons/24/outline/building-library.svg?raw';
import briefcase from 'heroicons/24/outline/briefcase.svg?raw';
import chevronUp from 'heroicons/24/outline/chevron-up.svg?raw';
import chevronDown from 'heroicons/24/outline/chevron-down.svg?raw';
import chevronLeft from 'heroicons/24/outline/chevron-left.svg?raw';
import chevronRight from 'heroicons/24/outline/chevron-right.svg?raw';
import bars3 from 'heroicons/24/outline/bars-3.svg?raw';
import xMark from 'heroicons/24/outline/x-mark.svg?raw';
import bolt from 'heroicons/24/outline/bolt.svg?raw';
import questionMarkCircle from 'heroicons/24/outline/question-mark-circle.svg?raw';
import rocketLaunch from 'heroicons/24/outline/rocket-launch.svg?raw';
import star from 'heroicons/24/outline/star.svg?raw';
import paintBrush from 'heroicons/24/outline/paint-brush.svg?raw';
import puzzlePiece from 'heroicons/24/outline/puzzle-piece.svg?raw';
import fire from 'heroicons/24/outline/fire.svg?raw';

// Drawn to match the Heroicons style (viewBox 0 0 24 24, stroke 1.5)
const palmtree = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="h-palmtree"><path d="M13 8c0-2.76-2.24-5-5-5S3 5.24 3 8s2.24 5 5 5c1.38 0 2.63-.56 3.54-1.46M12 12v9m1-9 2-2M13 15.5l3-1.5M13 18.5l2-1M6 21c0-2.76 2.24-5 5-5m-1.5-3.5L8 11.2M7.5 15.2l-1.5-1.5M7 18l-2-1"/></svg>';
const treePine = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="h-tree-pine"><path d="m12 2 10 10H2Z"/><path d="m12 8 8 8H4Z"/><path d="m12 14 6 6H6Z"/><path d="M12 20v2"/></svg>';

// Icon names used in the app
const icons = {
    Maximize: arrowsPointingOut,
    Mouse: cursorArrowRays,
    Globe: globeAlt,
    Camera: camera,
    MapPin: mapPin,
    Plane: paperAirplane,
    Landmark: buildingLibrary,
    Briefcase: briefcase,
    ChevronUp: chevronUp,
    ChevronDown: chevronDown,
    ChevronLeft: chevronLeft,
    ChevronRight: chevronRight,
    Menu: bars3,
    XMark: xMark,
    Zap: bolt,
    Palette: paintBrush,
    Help: questionMarkCircle,
    Rocket: rocketLaunch,
    Star: star,
    Gamepad: puzzlePiece,
    Fire: fire,
    Palmtree: palmtree,
    TreePine: treePine
};

export type IconName = keyof typeof icons;

/**
 * Returns the SVG markup of an icon
 */
export function getIcon(name: IconName): string {
    const svg = icons[name];
    return svg.includes('class=')
        ? svg.replace(/class="([^"]*)"/, 'class="$1 h-icon"')
        : svg.replace('<svg', '<svg aria-hidden="true" class="h-icon"');
}
