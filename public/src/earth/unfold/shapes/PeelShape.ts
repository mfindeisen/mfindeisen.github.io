import { PieceFlight, netBounds } from '../PieceFlight.js';
import { RADIUS, SheetBuilder, arcAlong, arcDepth, bump, clamp01, direction, mix, ramp, smooth, type Shape, type Stage, type Vec3 } from '../Sheet.js';

/** Turns of the peel from pole to pole */
const TURNS = 5;
const HALF_WIDTH = Math.PI / (2 * TURNS);
const STEP = Math.PI / 60;
const STEPS_PER_PIECE = 10;
const COLUMNS = 8;
/** Length of the strip that is bending at any time, as a share of half the peel */
const BEND_ZONE = 0.09;

/** Position of a point of the centre line, and the directions east, north and up there */
const FRAME_SIZE = 12;

/**
 * One continuous strip, like an orange peeled in one go. The two halves of the globe roll away from
 * each other and leave their skin behind. Its middle line keeps its exact length and its turns, so in
 * the plane it becomes the double spiral of Bartholdi and Henriques, a relative of the Euler spiral
 * ("Orange Peels and Fresnel Integrals", 2012). No strip of a sphere is perfectly flat, but the
 * stretch grows only towards the edges and stays below 5 % there (1 - cos of half the width).
 */
export class PeelShape implements Shape {
    readonly insideColor = 0xbdb098;
    readonly sheet;
    readonly flatSize;
    private flight: PieceFlight;

    /** Latitude of the centre line at every step, and half the width of the strip there */
    private lineLats: number[] = [];
    private halfSteps: number;
    private frames: Float64Array;
    /** What the numerical integration misses on the closed globe */
    private drift: Float64Array;

    /** Per vertex: the step along the strip, and the distance from the centre line */
    private steps: number[] = [];
    private offsets: number[] = [];
    /** Turns the flat spiral so that its long side is horizontal */
    private netAngle: number;
    private order: number[] = [];

    constructor() {
        const builder = new SheetBuilder();
        // Half a turn beyond the pole, where the strip narrows to a point
        const half = Math.round((TURNS + 1) * Math.PI / STEP);
        this.halfSteps = half;
        const total = 2 * half + 1;
        this.frames = new Float64Array(total * FRAME_SIZE);

        const bounds = Array.from({ length: total }, (_, s) => {
            const lat = (s - half) * STEP / (2 * TURNS);
            return [Math.max(lat - HALF_WIDTH, -Math.PI / 2), Math.min(lat + HALF_WIDTH, Math.PI / 2)];
        });
        this.lineLats = bounds.map(([south, north]) => (south + north) / 2);

        let length = 0;
        const lengths = this.lineLats.map((lat, s) => {
            if (s > half) length += Math.cos((lat + this.lineLats[s - 1]) / 2) * STEP;
            return length;
        });
        this.order = this.lineLats.map((_, s) => lengths[half + Math.abs(s - half)] / length);

        for (let start = 0, piece = 0; start < total - 1; start += STEPS_PER_PIECE, piece++) {
            const steps = Math.min(STEPS_PER_PIECE, total - 1 - start);
            const first = builder.count;
            // Written south to north, so rows and columns swap compared to the strip
            for (let j = 0; j <= COLUMNS; j++) {
                const v = j / COLUMNS;
                for (let i = 0; i <= steps; i++) {
                    const s = start + i;
                    const lat = mix(bounds[s][0], bounds[s][1], v);
                    // Longitude on the map, where every turn starts again at -180°
                    const turn = Math.round(((start + steps / 2 - half) * STEP) / (2 * Math.PI));
                    const lng = (s - half) * STEP - turn * 2 * Math.PI;
                    this.steps.push(s);
                    this.offsets.push(lat - this.lineLats[s]);
                    builder.vertex(lat, lng, {
                        edge: [v, 1 - v, 1],
                        // The knife follows the strip from the north pole to the south pole
                        reveal: 1 - s / (total - 1),
                        piece
                    });
                }
            }
            builder.grid(first, steps, COLUMNS);
        }
        this.sheet = builder.build();

        this.drift = new Float64Array(total * 3);
        this.integrate(() => 1);
        for (let s = 0; s < total; s++) {
            const exact = direction(this.lineLats[s], (s - half) * STEP);
            for (let c = 0; c < 3; c++) this.drift[s * 3 + c] = exact[c] - this.frames[s * FRAME_SIZE + c];
        }

        this.netAngle = 0;
        const net = this.flatNet();
        this.netAngle = this.widestAngle(net);
        const turned = this.flatNet();
        const size = netBounds(turned);
        this.flatSize = { width: size.width, height: size.height };
        this.flight = new PieceFlight(this.sheet, turned);
    }

    /** The rotation that makes the net as wide and low as possible */
    private widestAngle(net: Float32Array) {
        let best = 0;
        let lowest = Infinity;
        for (let degrees = -90; degrees < 90; degrees += 2) {
            const angle = degrees * Math.PI / 180;
            let height = 0;
            for (let i = 0; i < net.length; i += 2) {
                height = Math.max(height, Math.abs(net[i] * Math.sin(angle) + net[i + 1] * Math.cos(angle)));
            }
            if (height < lowest) {
                lowest = height;
                best = angle;
            }
        }
        return best;
    }

    private flatNet() {
        const positions = new Float32Array(this.sheet.count * 3);
        this.bendTo(1, positions, new Float32Array(this.sheet.count * 3));
        const net = new Float32Array(this.sheet.count * 2);
        for (let i = 0; i < this.sheet.count; i++) {
            net[i * 2] = positions[i * 3];
            net[i * 2 + 1] = positions[i * 3 + 1];
        }
        return net;
    }

    /**
     * Follows the centre line from the equator to both ends. Its turns within the surface (geodesic
     * curvature) always stay those on the globe. Only the bend out of the surface is scaled, from 1
     * for the globe to 0 for the plane, so the middle line keeps its length and all its angles.
     */
    private integrate(bend: (step: number) => number) {
        const { frames, halfSteps, lineLats } = this;
        const middle = halfSteps * FRAME_SIZE;
        frames.set([0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 1], middle);

        for (const sign of [1, -1]) {
            for (let n = 1; n <= halfSteps; n++) {
                const s = halfSteps + sign * n;
                const from = (s - sign) * FRAME_SIZE;
                const to = s * FRAME_SIZE;
                const lat = (lineLats[s] + lineLats[s - sign]) / 2;
                const dLng = sign * STEP;
                const dLat = lineLats[s] - lineLats[s - sign];
                const k = (bend(s) + bend(s - sign)) / 2;

                // Rotation of the frame during this step, in its own axes (east, north, up)
                const rx = -k * dLat;
                const ry = k * Math.cos(lat) * dLng;
                const rz = Math.sin(lat) * dLng;
                const angle = Math.hypot(rx, ry, rz) || 1e-12;
                const ax = rx / angle, ay = ry / angle, az = rz / angle;
                const c = Math.cos(angle), d = Math.sin(angle), e = 1 - c;
                const m = [
                    c + ax * ax * e, ax * ay * e - az * d, ax * az * e + ay * d,
                    ay * ax * e + az * d, c + ay * ay * e, ay * az * e - ax * d,
                    az * ax * e - ay * d, az * ay * e + ax * d, c + az * az * e
                ];
                for (let axis = 0; axis < 3; axis++) {
                    const x = frames[from + 3 + axis], y = frames[from + 6 + axis], z = frames[from + 9 + axis];
                    frames[to + 3 + axis] = x * m[0] + y * m[3] + z * m[6];
                    frames[to + 6 + axis] = x * m[1] + y * m[4] + z * m[7];
                    frames[to + 9 + axis] = x * m[2] + y * m[5] + z * m[8];
                    const east = (x + frames[to + 3 + axis]) / 2;
                    const north = (y + frames[to + 6 + axis]) / 2;
                    frames[to + axis] = frames[from + axis] + east * Math.cos(lat) * dLng + north * dLat;
                }
            }
        }
    }

    private bendTo(open: number, positions: Float32Array, normals: Float32Array) {
        // The skin peels off from the middle outwards. Each step is bent, bending back or flat.
        const front = open * (1 + BEND_ZONE);
        const bend = (s: number) => 1 - smooth(clamp01((front - this.order[s]) / BEND_ZONE));
        this.integrate(bend);

        const { frames, drift } = this;
        const cosNet = Math.cos(this.netAngle * smooth(open));
        const sinNet = Math.sin(this.netAngle * smooth(open));
        const plane = smooth(ramp(open, 0, 0.35));

        for (let i = 0; i < this.sheet.count; i++) {
            const s = this.steps[i];
            const f = s * FRAME_SIZE;
            const k = bend(s);
            const across = arcAlong(this.offsets[i], k);
            const depth = arcDepth(this.offsets[i], k);
            const sin = Math.sin(k * this.offsets[i]);
            const cos = Math.cos(k * this.offsets[i]);
            const correction = 1 - open;

            const x = frames[f] + drift[s * 3] * correction + frames[f + 6] * across + frames[f + 9] * depth;
            const y = frames[f + 1] + drift[s * 3 + 1] * correction + frames[f + 7] * across + frames[f + 10] * depth;
            const z = frames[f + 2] + drift[s * 3 + 2] * correction + frames[f + 8] * across + frames[f + 11] * depth;
            const nx = frames[f + 6] * sin + frames[f + 9] * cos;
            const ny = frames[f + 7] * sin + frames[f + 10] * cos;
            const nz = frames[f + 8] * sin + frames[f + 11] * cos;

            const o = i * 3;
            positions[o] = RADIUS * (x * cosNet - y * sinNet);
            positions[o + 1] = RADIUS * (x * sinNet + y * cosNet);
            positions[o + 2] = RADIUS * (z - plane);
            normals[o] = nx * cosNet - ny * sinNet;
            normals[o + 1] = nx * sinNet + ny * cosNet;
            normals[o + 2] = nz;
        }
    }

    place({ open, settle }: Stage, positions: Float32Array, normals: Float32Array) {
        if (settle > 0) this.flight.place(settle, positions, normals);
        else this.bendTo(open < 0.5 ? 2 * open * open : 1 - 2 * (1 - open) * (1 - open), positions, normals);
    }

    pose({ open }: Stage): Vec3 {
        const swing = bump(open);
        return [-0.55 * swing, 0.3 * swing, 0];
    }
}
