/** Phones, tablets and narrow windows: lighter textures, bottom sheet layout, earlier map handoff */
export function isSmallOrTouchScreen(): boolean {
    return window.innerWidth <= 768 || 'ontouchstart' in window;
}
