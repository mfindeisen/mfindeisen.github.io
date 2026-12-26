/**
 * MathUtils - Easing and interpolation helpers
 */
export class MathUtils {
    static easeInOutCubic(t: number) {
        return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }

    static easeInOutQuart(t: number) {
        return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
    }

    static lerp(start: number, end: number, factor: number) {
        return start + (end - start) * factor;
    }

    static clamp(value: number, min: number, max: number) {
        return Math.min(Math.max(value, min), max);
    }
}
