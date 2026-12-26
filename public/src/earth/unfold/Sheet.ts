/** Radius of the globe. The flat maps use the same scale, so lengths stay true while it unrolls. */
export const RADIUS = 2.5;

/** Web Mercator ends here, which makes the world a square */
export const MAX_LAT = 2 * Math.atan(Math.exp(Math.PI)) - Math.PI / 2;

export type Vec3 = [number, number, number];

export const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);
/** 0 before `from`, 1 after `to` */
export const ramp = (x: number, from: number, to: number) => clamp01((x - from) / (to - from));
export const smooth = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 at both ends, 1 in the middle */
export const bump = (x: number) => Math.sin(Math.PI * clamp01(x));
/** Progress of one element of a wave: `order` 0 goes first, 1 last, `spread` is the length of the wave */
export const wave = (t: number, order: number, spread: number) => smooth(clamp01(t * (1 + spread) - order * spread));

/** sin(kx)/k and (cos(kx) - 1)/k: end point of an arc of length x and curvature k, also for k = 0 */
export const arcAlong = (x: number, k: number) => (Math.abs(k * x) < 1e-4 ? x : Math.sin(k * x) / k);
export const arcDepth = (x: number, k: number) => (Math.abs(k * x) < 1e-4 ? -k * x * x / 2 : (Math.cos(k * x) - 1) / k);

export function direction(lat: number, lng: number): Vec3 {
    return [Math.cos(lat) * Math.sin(lng), Math.sin(lat), Math.cos(lat) * Math.cos(lng)];
}

export function latLng([x, y, z]: Vec3): [number, number] {
    return [Math.asin(Math.min(Math.max(y, -1), 1)), Math.atan2(x, z)];
}

export function mercatorY(lat: number) {
    const clamped = Math.min(Math.max(lat, -MAX_LAT), MAX_LAT);
    return Math.log(Math.tan(Math.PI / 4 + clamped / 2));
}

/**
 * Longitudes of one facet without the jump from +180° to -180°. A facet across the antimeridian
 * therefore ends a little outside the map instead of being stretched all the way over it.
 */
export function unwrapLngs(lngs: number[]): number[] {
    if (Math.max(...lngs) - Math.min(...lngs) <= Math.PI) return lngs;
    const east = lngs.filter(lng => lng > 0).length * 2 >= lngs.length;
    return lngs.map(lng => {
        if (east && lng < 0) return lng + 2 * Math.PI;
        if (!east && lng > 0) return lng - 2 * Math.PI;
        return lng;
    });
}

/** Edge value of a vertex that belongs to no seam */
export const NO_EDGE: Vec3 = [1, 1, 1];

export type VertexOptions = {
    /** Distances to up to three seams, 0 on the seam. Has to be linear across each triangle. */
    edge?: Vec3;
    /** When the seam is drawn at this vertex, 0 first and 1 last. Above 1 it never is. */
    reveal?: number;
    /** Rigid part of the net this vertex belongs to */
    piece?: number;
};

/** The surface of the Earth as a mesh, with everything about it that does not depend on the shape */
export type Sheet = {
    count: number;
    directions: Float32Array;
    /** Where each vertex ends up on the Web Mercator map (x, y) */
    mercator: Float32Array;
    edges: Float32Array;
    reveal: Float32Array;
    pieces: Uint16Array;
    pieceCount: number;
    indices: Uint32Array;
};

export class SheetBuilder {
    private directions: number[] = [];
    private mercator: number[] = [];
    private edges: number[] = [];
    private reveal: number[] = [];
    private pieces: number[] = [];
    private indices: number[] = [];

    get count() {
        return this.pieces.length;
    }

    /** The longitude may lie beyond ±180°, see unwrapLngs() */
    vertex(lat: number, lng: number, { edge = NO_EDGE, reveal = 2, piece = 0 }: VertexOptions = {}) {
        this.directions.push(...direction(lat, lng));
        this.mercator.push(lng * RADIUS, mercatorY(lat) * RADIUS);
        this.edges.push(...edge);
        this.reveal.push(reveal);
        this.pieces.push(piece);
        return this.count - 1;
    }

    /** Counter-clockwise as seen from space */
    triangle(a: number, b: number, c: number) {
        this.indices.push(a, b, c);
    }

    /** Joins a grid of vertices that was added row by row, from west to east and south to north */
    grid(first: number, columns: number, rows: number) {
        for (let j = 0; j < rows; j++) {
            for (let i = 0; i < columns; i++) {
                const a = first + j * (columns + 1) + i;
                const c = a + columns + 1;
                this.triangle(a, a + 1, c + 1);
                this.triangle(a, c + 1, c);
            }
        }
    }

    build(): Sheet {
        return {
            count: this.count,
            directions: new Float32Array(this.directions),
            mercator: new Float32Array(this.mercator),
            edges: new Float32Array(this.edges),
            reveal: new Float32Array(this.reveal),
            pieces: new Uint16Array(this.pieces),
            pieceCount: this.pieces.reduce((max, piece) => Math.max(max, piece), 0) + 1,
            indices: new Uint32Array(this.indices)
        };
    }
}

export type Stage = {
    /** 0 = globe, 1 = flat net */
    open: number;
    /** 0 = flat net, 1 = Web Mercator map */
    settle: number;
};

/** One way to get the surface of the globe into the plane */
export interface Shape {
    readonly sheet: Sheet;
    /** Size of the flat net, which the camera frames before it zooms in */
    readonly flatSize: { width: number; height: number };
    readonly insideColor: number;
    /**
     * Writes the position and normal of every vertex. At open 0 this has to be the globe, at
     * settle 1 the Web Mercator map in the plane z = 0 with 0°/0° at the origin.
     */
    place(stage: Stage, positions: Float32Array, normals: Float32Array): void;
    /** Extra rotation (x, y, z) that shows the opening net from its best side. Zero at both ends. */
    pose?(stage: Stage): Vec3;
}
