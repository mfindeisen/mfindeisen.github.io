import { normalize, sub, type HingedFace } from '../HingeTree.js';
import { HingedSheet } from '../HingedSheet.js';
import { facingOut } from '../icosahedron.js';
import { PieceFlight } from '../PieceFlight.js';
import { RADIUS, SheetBuilder, bump, latLng, ramp, smooth, unwrapLngs, wave, type Shape, type Stage, type Vec3 } from '../Sheet.js';

/** Buckminster Fuller's orientation of the icosahedron, which puts all twelve corners into the sea */
const NORTHERN_CORNERS: Vec3[] = [
    [0.420152426708710, 0.078145249402782, 0.904082550615019],
    [0.995009439436241, -0.091347795276427, 0.040147175877166],
    [0.518836730327364, 0.835420380378235, 0.181331837557262],
    [-0.414682225320335, 0.655962405434800, 0.630675807891475],
    [-0.515455959944041, -0.381716898287133, 0.767200992517747],
    [0.355781402532944, -0.843580002466178, 0.402234226602925]
];

/**
 * Fuller's net of 1954, starting from the face around the north pole. Two faces are split, so that
 * neither Australia nor Antarctica nor Japan is cut: `part` picks the sectors of the face that
 * belong here. A sector is the sixth of a face between a corner and the middle of an edge.
 */
type Sector = { corner: number; edge: [number, number] };
type NetFace = { corners: [number, number, number]; parent: number; part?: (sector: Sector) => boolean };
const touches = (sector: Sector, a: number, b: number) => sector.edge.includes(a) && sector.edge.includes(b);

const NET: NetFace[] = [
    { corners: [1, 4, 5], parent: -1 },
    { corners: [1, 3, 4], parent: 0 },
    { corners: [1, 5, 6], parent: 0 },
    { corners: [4, 5, 10], parent: 0 },
    { corners: [1, 2, 3], parent: 1 },
    { corners: [3, 4, 9], parent: 1 },
    { corners: [1, 2, 6], parent: 4 },
    { corners: [2, 3, 8], parent: 4 },
    { corners: [3, 8, 9], parent: 5 },
    { corners: [4, 9, 10], parent: 5, part: sector => !touches(sector, 4, 10) },
    { corners: [4, 9, 10], parent: 3, part: sector => touches(sector, 4, 10) },
    { corners: [9, 10, 12], parent: 9 },
    { corners: [8, 9, 12], parent: 11, part: sector => touches(sector, 8, 9) || (touches(sector, 9, 12) && sector.corner === 9) },
    { corners: [5, 6, 11], parent: 2 },
    { corners: [5, 10, 11], parent: 13 },
    { corners: [6, 7, 11], parent: 13 },
    { corners: [2, 6, 7], parent: 15 },
    { corners: [7, 11, 12], parent: 15 },
    { corners: [10, 11, 12], parent: 14 },
    { corners: [7, 8, 12], parent: 17 },
    { corners: [2, 7, 8], parent: 19 },
    { corners: [8, 9, 12], parent: 19, part: sector => touches(sector, 8, 12) || (touches(sector, 9, 12) && sector.corner === 12) }
];

/** Subdivisions of each of the six right-angled sectors of a face */
const DETAIL = 9;

/** Angle an edge covers on the globe. On paper the edges get exactly this length. */
const EDGE_ARC = 2 * Math.asin(Math.sqrt(5 - Math.sqrt(5)) / Math.sqrt(10));
const EDGE_CHORD = Math.sqrt(8) / Math.sqrt(5 + Math.sqrt(5));
const EDGE_DISTANCE = Math.sqrt(3 + Math.sqrt(5)) / Math.sqrt(5 + Math.sqrt(5));

/**
 * Fuller's transformation: turns the gnomonic projection of a face (barycentric coordinates) into
 * one with a true scale along all edges. In the formulation of Robert W. Gray (1995).
 */
export function fullerWeights(gnomonic: Vec3): Vec3 {
    const arcs = gnomonic.map(b => 0.5 + Math.atan(EDGE_CHORD * (b - 0.5) / EDGE_DISTANCE) / EDGE_ARC);
    // The three arcs do not add up to exactly 1. Fuller's net places the point in the middle of the gap.
    const gap = (1 - arcs[0] - arcs[1] - arcs[2]) / 3;
    return [arcs[0] + gap, arcs[1] + gap, arcs[2] + gap];
}

/**
 * The Dymaxion or Airocean map: the globe becomes an icosahedron, and that unfolds into the one
 * net that shows all continents as a single, nearly uninterrupted island in one ocean.
 */
export class DymaxionShape implements Shape {
    readonly insideColor = 0x2a323d;
    readonly sheet;
    readonly flatSize;
    private hinged: HingedSheet;
    private flight: PieceFlight;
    private weights: number[] = [];
    private faceOf: number[] = [];
    private sectors = 0;

    constructor() {
        // Fuller's axes to those of the scene: x east, y north, z towards 0°/0°
        const northern = NORTHERN_CORNERS.map(([x, y, z]): Vec3 => normalize([y, z, x]));
        const opposite = (corner: number) => northern[corner - 1].map(c => -c) as Vec3;
        // Counted from 1, as in Fuller's numbering. Corners 7 to 12 are opposite of the northern ones.
        const unit: Vec3[] = [[0, 0, 0], ...northern, ...[4, 5, 6, 2, 3, 1].map(opposite)];

        const scale = EDGE_ARC / EDGE_CHORD * RADIUS;
        const solid = unit.map(v => v.map(c => c * scale) as Vec3);
        const faces: HingedFace[] = NET.map(({ corners, parent }) => ({ corners: facingOut(unit, corners), parent }));

        const builder = new SheetBuilder();
        faces.forEach(({ corners }, f) => this.addFace(builder, unit, corners, f, NET[f].part));
        this.sheet = builder.build();

        // Corner 1 of the root points up in Fuller's layout
        const root = faces[0].corners.map(corner => unit[corner]);
        const centre = [0, 1, 2].map(c => (root[0][c] + root[1][c] + root[2][c]) / 3) as Vec3;
        this.hinged = new HingedSheet(solid, faces, this.sheet, new Uint16Array(this.faceOf), new Float32Array(this.weights), sub(unit[1], centre));
        this.flatSize = this.hinged.size;
        this.flight = new PieceFlight(this.sheet, this.hinged.net);
    }

    /** A face as six sectors (corner, middle of an edge, centre), so split faces are nothing special */
    private addFace(builder: SheetBuilder, unit: Vec3[], corners: [number, number, number], face: number, part?: NetFace['part']) {
        for (let c = 0; c < 3; c++) {
            for (const side of [1, 2]) {
                const other = (c + side) % 3;
                if (part && !part({ corner: corners[c], edge: [corners[c], corners[other]] })) continue;

                // On the way to the map every sector flies on its own
                const piece = this.sectors++;
                const corner: Vec3 = [0, 0, 0];
                corner[c] = 1;
                const middle: Vec3 = [0, 0, 0];
                middle[c] = middle[other] = 0.5;
                const centre: Vec3 = [1 / 3, 1 / 3, 1 / 3];
                // Keep the triangles counter-clockwise on both sides of the altitude
                const [a, b] = side === 1 ? [corner, middle] : [middle, corner];

                const point = (i: number, j: number) => {
                    const [u, v] = [i / DETAIL, j / DETAIL];
                    return [0, 1, 2].map(n => a[n] * (1 - u - v) + b[n] * u + centre[n] * v) as Vec3;
                };
                const triangle = (points: [number, number][]) => {
                    const gnomonic = points.map(([i, j]) => point(i, j));
                    const places = gnomonic.map(w => latLng(normalize([0, 1, 2].map(axis =>
                        w[0] * unit[corners[0]][axis] + w[1] * unit[corners[1]][axis] + w[2] * unit[corners[2]][axis]
                    ) as Vec3)));
                    const lngs = unwrapLngs(places.map(([, lng]) => lng));
                    const ids = gnomonic.map((w, n) => {
                        this.weights.push(...fullerWeights(w));
                        this.faceOf.push(face);
                        return builder.vertex(places[n][0], lngs[n], {
                            edge: [points[n][1] / DETAIL, 1, 1],
                            // The seams grow from the corners and meet in the middle of the edges
                            reveal: 1.5 * (1 - w[c]),
                            piece
                        });
                    });
                    builder.triangle(ids[0], ids[1], ids[2]);
                };

                for (let j = 0; j < DETAIL; j++) {
                    for (let i = 0; i < DETAIL - j; i++) {
                        triangle([[i, j], [i + 1, j], [i, j + 1]]);
                        if (i + j < DETAIL - 1) triangle([[i + 1, j], [i + 1, j + 1], [i, j + 1]]);
                    }
                }
            }
        }
    }

    place({ open, settle }: Stage, positions: Float32Array, normals: Float32Array) {
        if (settle > 0) {
            this.flight.place(settle, positions, normals);
            return;
        }
        const { tree, maxDepth } = this.hinged;
        const hinges = ramp(open, 0.22, 1);
        this.hinged.place({
            faceted: smooth(ramp(open, 0, 0.36)),
            // The far ends of the net let go first
            closed: face => 1 - wave(hinges, 1 - tree.depth[face] / maxDepth, 0.6),
            turned: smooth(ramp(open, 0.1, 0.92))
        }, positions, normals);
    }

    pose({ open }: Stage): Vec3 {
        const swing = bump(ramp(open, 0.2, 1));
        return [-0.5 * swing, 0.25 * swing, 0];
    }
}
