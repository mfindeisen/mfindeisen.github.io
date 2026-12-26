import { RADIUS, bump, mix, smooth, wave, type Sheet } from './Sheet.js';

/** Share of the flight that the furthest piece waits for the nearest */
const SPREAD = 0.9;
/** Pieces shrink a little in the air, so they stay apart */
const SHRINK = 0.3;

/**
 * Carries the pieces of a flat net to their places on the Mercator map. Every piece moves and turns
 * as a whole and only then takes on the stretch of the projection, so nothing collapses on the way.
 */
export class PieceFlight {
    private centres: Float32Array;
    private targets: Float32Array;
    private angles: Float32Array;
    private order: Float32Array;
    private depth: Float32Array;

    constructor(private sheet: Sheet, private net: Float32Array) {
        const { count, pieceCount, pieces, mercator } = sheet;
        this.centres = new Float32Array(pieceCount * 2);
        this.targets = new Float32Array(pieceCount * 2);
        this.angles = new Float32Array(pieceCount);
        this.order = new Float32Array(pieceCount);
        this.depth = new Float32Array(pieceCount);

        const size = new Float32Array(pieceCount);
        for (let i = 0; i < count; i++) {
            const p = pieces[i];
            size[p]++;
            for (let c = 0; c < 2; c++) {
                this.centres[p * 2 + c] += net[i * 2 + c];
                this.targets[p * 2 + c] += mercator[i * 2 + c];
            }
        }
        for (let p = 0; p < pieceCount; p++) {
            for (let c = 0; c < 2; c++) {
                this.centres[p * 2 + c] /= size[p];
                this.targets[p * 2 + c] /= size[p];
            }
        }

        // The turn that matches the piece best to its shape on the map (2D Procrustes)
        const cross = new Float64Array(pieceCount);
        const dot = new Float64Array(pieceCount);
        for (let i = 0; i < count; i++) {
            const p = pieces[i];
            const nx = net[i * 2] - this.centres[p * 2];
            const ny = net[i * 2 + 1] - this.centres[p * 2 + 1];
            const mx = mercator[i * 2] - this.targets[p * 2];
            const my = mercator[i * 2 + 1] - this.targets[p * 2 + 1];
            cross[p] += nx * my - ny * mx;
            dot[p] += nx * mx + ny * my;
        }

        const reach = RADIUS * Math.PI;
        for (let p = 0; p < pieceCount; p++) {
            this.angles[p] = Math.atan2(cross[p], dot[p]);
            const distance = Math.hypot(this.targets[p * 2], this.targets[p * 2 + 1]);
            this.order[p] = Math.min(distance / reach, 1);
            // Pieces cross at different depths, always behind those that have already landed
            const scatter = (p * 0.61803398875) % 1;
            const travel = Math.hypot(this.targets[p * 2] - this.centres[p * 2], this.targets[p * 2 + 1] - this.centres[p * 2 + 1]);
            this.depth[p] = Math.min(travel / reach, 1) * (0.6 + 1.6 * scatter);
        }
    }

    place(settle: number, positions: Float32Array, normals: Float32Array) {
        const { count, pieces, mercator } = this.sheet;
        const { net, centres, targets, angles, order, depth } = this;

        for (let i = 0; i < count; i++) {
            const p = pieces[i];
            const t = wave(settle, order[p], SPREAD);
            const turn = angles[p] * t;
            const back = turn - angles[p];
            const cosTurn = Math.cos(turn);
            const sinTurn = Math.sin(turn);
            const cosBack = Math.cos(back);
            const sinBack = Math.sin(back);

            const nx = net[i * 2] - centres[p * 2];
            const ny = net[i * 2 + 1] - centres[p * 2 + 1];
            const mx = mercator[i * 2] - targets[p * 2];
            const my = mercator[i * 2 + 1] - targets[p * 2 + 1];
            const stretch = smooth(t);
            const size = 1 - SHRINK * bump(t);

            const o = i * 3;
            positions[o] = mix(centres[p * 2], targets[p * 2], t)
                + mix(nx * cosTurn - ny * sinTurn, mx * cosBack - my * sinBack, stretch) * size;
            positions[o + 1] = mix(centres[p * 2 + 1], targets[p * 2 + 1], t)
                + mix(nx * sinTurn + ny * cosTurn, mx * sinBack + my * cosBack, stretch) * size;
            positions[o + 2] = -bump(t) * depth[p];
            normals[o] = 0;
            normals[o + 1] = 0;
            normals[o + 2] = 1;
        }
    }
}

/** Size of a flat net, and the shift that would centre it */
export function netBounds(net: Float32Array) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < net.length; i += 2) {
        minX = Math.min(minX, net[i]);
        maxX = Math.max(maxX, net[i]);
        minY = Math.min(minY, net[i + 1]);
        maxY = Math.max(maxY, net[i + 1]);
    }
    return { width: maxX - minX, height: maxY - minY, x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
}
