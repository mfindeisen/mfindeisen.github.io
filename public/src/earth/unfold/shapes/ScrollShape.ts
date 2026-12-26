import { MAX_LAT, RADIUS, SheetBuilder, bump, clamp01, mercatorY, mix, ramp, smooth, wave, type Shape, type Stage, type Vec3 } from '../Sheet.js';

const COLUMNS = 192;
const ROWS = 96;
/** Radius of the last bit of the scroll before it lies flat, as a share of the globe radius */
const TIGHTEST_ROLL = 0.2;

/**
 * The construction behind the Mercator map: the globe is stretched onto the cylinder that touches
 * it at the equator, and the cylinder is rolled out to both sides like a papyrus scroll.
 */
export class ScrollShape implements Shape {
    readonly insideColor = 0xb5a688;
    readonly flatSize = { width: 2 * Math.PI * RADIUS, height: 2 * Math.PI * RADIUS };
    readonly sheet;
    private lats: number[] = [];
    private lngs: number[] = [];

    constructor() {
        const builder = new SheetBuilder();
        const top = mercatorY(MAX_LAT);
        for (let j = 0; j <= ROWS; j++) {
            for (let i = 0; i <= COLUMNS; i++) {
                const lat = this.rowLat(j, top);
                const lng = Math.PI * (2 * i / COLUMNS - 1);
                this.lats.push(lat);
                this.lngs.push(lng);
                builder.vertex(lat, lng, {
                    // The cut at 180°, the rims of the cylinder and the equator, where it touches the globe
                    edge: [
                        1 - Math.abs(2 * i / COLUMNS - 1),
                        Math.abs(Math.min(j, ROWS - j) - 1) / (ROWS / 2 - 1),
                        Math.abs(2 * j / ROWS - 1)
                    ],
                    // Drawn from the front to the far side
                    reveal: 0.95 * Math.abs(lng) / Math.PI
                });
            }
        }
        builder.grid(0, COLUMNS, ROWS);
        this.sheet = builder.build();
    }

    /** Rows halfway between even spacing on the globe and on the map. The outermost ones are the polar caps. */
    private rowLat(row: number, top: number) {
        if (row === 0) return -Math.PI / 2;
        if (row === ROWS) return Math.PI / 2;
        const v = 2 * (row - 1) / (ROWS - 2) - 1;
        return mix(v * MAX_LAT, 2 * Math.atan(Math.exp(v * top)) - Math.PI / 2, 0.5);
    }

    place({ open }: Stage, positions: Float32Array, normals: Float32Array) {
        const wrap = ramp(open, 0, 0.5);
        const unroll = smooth(ramp(open, 0.36, 1));

        // Everything beyond the flat middle hangs on as a roll that gets smaller and tighter
        const flat = Math.PI * unroll;
        const roll = mix(1, TIGHTEST_ROLL, smooth(clamp01(unroll * 1.15)));
        const plane = mix(1, 0, unroll);

        for (let i = 0; i < this.sheet.count; i++) {
            const lat = this.lats[i];
            const lng = this.lngs[i];
            // The cylinder touches the equator first and the poles last
            const onCylinder = wave(wrap, Math.abs(lat) / (Math.PI / 2), 0.7);
            const cos = Math.cos(lat);
            const radius = mix(cos, 1, onCylinder);

            const beyond = Math.max(Math.abs(lng) - flat, 0);
            const angle = beyond / roll * Math.sign(lng);
            const sin = Math.sin(angle);
            const cosRoll = Math.cos(angle);

            const o = i * 3;
            positions[o] = RADIUS * (lng - beyond * Math.sign(lng) + roll * sin - (1 - radius) * sin);
            positions[o + 1] = RADIUS * mix(Math.sin(lat), mercatorY(lat), onCylinder);
            positions[o + 2] = RADIUS * (plane + roll * (cosRoll - 1) - (1 - radius) * cosRoll);

            const ny = mix(Math.sin(lat), 0, onCylinder);
            const horizontal = Math.sqrt(1 - ny * ny);
            normals[o] = sin * horizontal;
            normals[o + 1] = ny;
            normals[o + 2] = cosRoll * horizontal;
        }
    }

    pose({ open }: Stage): Vec3 {
        const swing = bump(ramp(open, 0.15, 1));
        return [0.62 * swing, -0.3 * swing, 0];
    }
}
