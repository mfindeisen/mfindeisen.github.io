import { RADIUS, SheetBuilder, arcAlong, arcDepth, bump, mix, ramp, smooth, wave, type Shape, type Stage, type Vec3 } from '../Sheet.js';

const PETALS = 8;
const PETAL_ANGLE = 2 * Math.PI / PETALS;
const COLUMNS = 14;
const ROWS = 90;
/** Distance from 0°/0° at which the cuts begin, and where the petals have their true width */
const HEART = Math.PI * 38 / 180;
const PETAL_START = Math.PI * 88 / 180;

/**
 * A star projection after Hermann Berghaus (1879), here centred on 0°/0°. The heart is an azimuthal
 * equidistant map. Around it the far side of the globe opens in eight petals that keep their true
 * length and width, so every distance from the centre is correct.
 */
export class BlossomShape implements Shape {
    readonly insideColor = 0x555c66;
    readonly flatSize = { width: 2 * Math.PI * RADIUS, height: 2 * Math.PI * RADIUS };
    readonly sheet;
    /** Per vertex: petal, row, and the angle around the centre relative to the middle of the petal */
    private petals: number[] = [];
    private rows: number[] = [];
    private offsets: number[] = [];
    private spine = new Float64Array(PETALS * (ROWS + 1) * 3);

    constructor() {
        const builder = new SheetBuilder();
        for (let p = 0; p < PETALS; p++) {
            // Cuts run along the meridian 180°, so no petal lies on both ends of the map
            const middle = (p + 0.5) * PETAL_ANGLE;
            const east = Math.cos(middle) > 0;
            const first = builder.count;
            for (let i = 0; i <= COLUMNS; i++) {
                const u = i / COLUMNS;
                const offset = (u - 0.5) * PETAL_ANGLE;
                const angle = middle + offset;
                for (let j = 0; j <= ROWS; j++) {
                    const distance = Math.PI * j / ROWS;
                    const lat = Math.asin(Math.sin(distance) * Math.sin(angle));
                    const x = Math.sin(distance) * Math.cos(angle);
                    const onMeridian = Math.abs(x) < 1e-9;
                    const lng = onMeridian
                        ? (distance > Math.PI / 2 ? (east ? Math.PI : -Math.PI) : 0)
                        : Math.atan2(x, Math.cos(distance));
                    this.petals.push(p);
                    this.rows.push(j);
                    this.offsets.push(offset);
                    builder.vertex(lat, lng, {
                        edge: [u, 1 - u, 1],
                        // The cuts start around the heart and run to the far side. The heart stays whole.
                        reveal: distance < HEART - 1e-6 ? 2 : (distance - HEART) / (Math.PI - HEART),
                        piece: p
                    });
                }
            }
            builder.grid(first, ROWS, COLUMNS);
        }
        this.sheet = builder.build();
    }

    /** Middle line of every petal: distance from the axis, depth, and slope */
    private bendSpines(open: number) {
        const step = Math.PI / ROWS;
        for (let p = 0; p < PETALS; p++) {
            // The petals follow each other around the flower
            const local = ramp(open, 0.16 * p / PETALS, 0.84 + 0.16 * p / PETALS);
            let radius = 0;
            let depth = 1;
            let slope = 0;
            this.spine.set([radius, depth, slope], p * (ROWS + 1) * 3);
            for (let j = 1; j <= ROWS; j++) {
                // The heart flattens first, the tips stay curled up the longest
                const curl = 1 - wave(local, (j - 0.5) / ROWS, 0.8);
                const mid = slope + curl * step / 2;
                // Chord of the arc, so the closed flower is exactly the globe
                const chord = 2 * arcAlong(step / 2, curl);
                radius += Math.cos(mid) * chord;
                depth -= Math.sin(mid) * chord;
                slope += curl * step;
                this.spine.set([radius, depth, slope], (p * (ROWS + 1) + j) * 3);
            }
        }
    }

    place({ open, settle }: Stage, positions: Float32Array, normals: Float32Array) {
        this.bendSpines(open);
        const { mercator } = this.sheet;
        const plane = smooth(ramp(open, 0, 0.8));

        for (let i = 0; i < this.sheet.count; i++) {
            const p = this.petals[i];
            const j = this.rows[i];
            const offset = this.offsets[i];
            const s = (p * (ROWS + 1) + j) * 3;
            const distance = Math.PI * j / ROWS;
            const flatness = wave(ramp(open, 0.16 * p / PETALS, 0.84 + 0.16 * p / PETALS), j / ROWS, 0.8);

            // The heart is stretched to a full disc. Outside, a parallel keeps its length and its curvature.
            const petal = smooth(ramp(distance, HEART, PETAL_START));
            const width = mix(Math.sin(distance), mix(distance, Math.sin(distance), petal), flatness);
            const bend = mix(1, mix(1, Math.cos(distance), petal), flatness);

            const radius = this.spine[s] + width * arcDepth(offset, bend);
            const across = width * arcAlong(offset, bend);
            const slope = this.spine[s + 2];
            const middle = (p + 0.5) * PETAL_ANGLE;
            const cos = Math.cos(middle);
            const sin = Math.sin(middle);

            const o = i * 3;
            positions[o] = RADIUS * (radius * cos - across * sin);
            positions[o + 1] = RADIUS * (radius * sin + across * cos);
            positions[o + 2] = RADIUS * (this.spine[s + 1] - plane);

            const around = middle + offset * mix(1, 1 - petal, flatness);
            normals[o] = Math.sin(slope) * Math.cos(around);
            normals[o + 1] = Math.sin(slope) * Math.sin(around);
            normals[o + 2] = Math.cos(slope);

            if (settle > 0) {
                const landed = wave(settle, j / ROWS, 0.6);
                positions[o] = mix(positions[o], mercator[i * 2], landed);
                positions[o + 1] = mix(positions[o + 1], mercator[i * 2 + 1], landed);
                positions[o + 2] *= 1 - landed;
            }
        }
    }

    pose({ open }: Stage): Vec3 {
        const swing = bump(open);
        return [-0.62 * swing, 0.42 * swing, 0.5 * swing];
    }
}
