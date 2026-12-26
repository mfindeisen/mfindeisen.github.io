import { RADIUS, SheetBuilder, arcAlong, arcDepth, bump, mercatorY, mix, ramp, smooth, wave, type Shape, type Stage, type Vec3 } from '../Sheet.js';

const GORES = 12;
const GORE_WIDTH = 2 * Math.PI / GORES;
const COLUMNS = 10;
const ROWS = 80;

/**
 * Globe makers print the Earth on twelve spindle-shaped paper gores and paste them onto a ball.
 * This takes them off again: the chain of gores swings open along the equator and every gore
 * straightens without being stretched. Then follows Mercator's trick: each parallel is
 * widened until the gaps close, and the meridians are stretched by the same factor.
 */
export class GoresShape implements Shape {
    readonly insideColor = 0xbdb5a2;
    readonly flatSize = { width: 2 * Math.PI * RADIUS, height: Math.PI * RADIUS };
    readonly sheet;
    private lats: number[] = [];
    /** Middle meridian of the gore, and the longitude relative to it */
    private middles: number[] = [];
    private offsets: number[] = [];

    constructor() {
        const builder = new SheetBuilder();
        // Gores are centred on 0°, ±30° ... so the one at 180° is split between both ends
        for (let g = -GORES / 2; g <= GORES / 2; g++) {
            const middle = g * GORE_WIDTH;
            const west = g === -GORES / 2 ? 0 : -GORE_WIDTH / 2;
            const east = g === GORES / 2 ? 0 : GORE_WIDTH / 2;
            const first = builder.count;
            for (let j = 0; j <= ROWS; j++) {
                const lat = Math.PI * (j / ROWS - 0.5);
                for (let i = 0; i <= COLUMNS; i++) {
                    const u = i / COLUMNS;
                    const offset = mix(west, east, u);
                    this.lats.push(lat);
                    this.middles.push(middle);
                    this.offsets.push(offset);
                    builder.vertex(lat, middle + offset, {
                        edge: [u, 1 - u, 1],
                        // All cuts run from the north pole to the south pole
                        reveal: 1 - j / ROWS,
                        piece: g + GORES / 2
                    });
                }
            }
            builder.grid(first, COLUMNS, ROWS);
        }
        this.sheet = builder.build();
    }

    place({ open, settle }: Stage, positions: Float32Array, normals: Float32Array) {
        // Curvature of the equator, 1 on the globe and 0 when it is a straight line
        const equator = 1 - smooth(ramp(open, 0, 0.72));
        const plane = smooth(ramp(open, 0, 0.9));
        const widen = ramp(settle, 0, 0.6);
        const lengthen = smooth(ramp(settle, 0.35, 1));

        for (let i = 0; i < this.sheet.count; i++) {
            const lat = this.lats[i];
            const middle = this.middles[i];
            const offset = this.offsets[i];

            // The gores straighten one after the other, starting in the middle
            const order = Math.abs(middle) / Math.PI;
            const bend = 1 - wave(ramp(open, 0.22, 1), order, 0.45);
            // Widening starts at the equator and runs to the poles
            const cos = mix(Math.cos(lat), 1, wave(widen, Math.abs(lat) / (Math.PI / 2), 0.5));

            const turn = equator * middle;
            const sinTurn = Math.sin(turn);
            const cosTurn = Math.cos(turn);
            const along = cos * arcAlong(offset, bend);
            const depth = arcDepth(lat, bend) + cos * arcDepth(offset, bend);

            const o = i * 3;
            positions[o] = RADIUS * (arcAlong(middle, equator) + cosTurn * along + sinTurn * depth);
            positions[o + 1] = RADIUS * mix(arcAlong(lat, bend), mercatorY(lat), lengthen);
            positions[o + 2] = RADIUS * (1 - plane + arcDepth(middle, equator) - sinTurn * along + cosTurn * depth);

            const tiltUp = bend * lat;
            const tiltAcross = turn + bend * offset;
            normals[o] = Math.cos(tiltUp) * Math.sin(tiltAcross);
            normals[o + 1] = Math.sin(tiltUp);
            normals[o + 2] = Math.cos(tiltUp) * Math.cos(tiltAcross);
        }
    }

    pose({ open }: Stage): Vec3 {
        const swing = bump(open);
        return [0.5 * swing, 0.22 * swing, 0];
    }
}
