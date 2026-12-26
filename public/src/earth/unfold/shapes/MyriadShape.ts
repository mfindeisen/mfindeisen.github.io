import { normalize, sub, dot, type HingedFace } from '../HingeTree.js';
import { HingedSheet } from '../HingedSheet.js';
import { edgeKey, facesByEdge, geodesicSphere, type SolidMesh } from '../icosahedron.js';
import { isLand } from '../landMask.js';
import { PieceFlight } from '../PieceFlight.js';
import { NO_EDGE, RADIUS, SheetBuilder, bump, latLng, ramp, smooth, unwrapLngs, wave, type Shape, type Stage, type Vec3 } from '../Sheet.js';

/** Level 4 has 5,120 faces */
const LEVEL = 4;
/** Keeps faces on land together before anything else */
const LAND_BONUS = 10;
/** Beyond that, cuts go where the net is far from 0°/0° */
const DISTANCE_WEIGHT = 3;

/**
 * A myriahedral projection after Jarke van Wijk ("Unfolding the Earth", 2008): the globe is a solid
 * with thousands of faces, and a spanning tree decides which edges become hinges and which are cut.
 * The faces keep their true shape and size, and here nearly all cuts run through the oceans.
 */
export class MyriadShape implements Shape {
    readonly insideColor = 0x2a363c;
    readonly sheet;
    readonly flatSize;
    private hinged: HingedSheet;
    private flight: PieceFlight;

    constructor() {
        const solid = geodesicSphere(LEVEL);
        const { faces, hinges } = this.unfoldOrder(solid);

        const builder = new SheetBuilder();
        const weights: number[] = [];
        faces.forEach(({ corners }, piece) => {
            const places = corners.map(corner => latLng(solid.vertices[corner]));
            const lngs = unwrapLngs(places.map(([, lng]) => lng));
            // An edge value of 0 at both ends of a cut and 1 at the corner opposite of it
            const cut = [0, 1, 2].map(c => !hinges.has(edgeKey(corners[(c + 1) % 3], corners[(c + 2) % 3])));
            const ids = corners.map((corner, c) => {
                const edge = NO_EDGE.map((_, e) => (cut[e] && e !== c ? 0 : 1)) as Vec3;
                const one = [0, 0, 0];
                one[c] = 1;
                weights.push(...one);
                return builder.vertex(places[c][0], lngs[c], {
                    edge,
                    // The cuts spread from the front to the far side
                    reveal: 0.95 * (1 - solid.vertices[corner][2]) / 2,
                    piece
                });
            });
            builder.triangle(ids[0], ids[1], ids[2]);
        });
        this.sheet = builder.build();

        const vertices = solid.vertices.map(v => v.map(c => c * RADIUS) as Vec3);
        this.hinged = new HingedSheet(vertices, faces, this.sheet, this.sheet.pieces, new Float32Array(weights), [0, 1, 0]);
        this.flatSize = this.hinged.size;
        this.flight = new PieceFlight(this.sheet, this.hinged.net);
    }

    /** Steps from every vertex to the coast, positive on land and negative in the sea */
    private inland({ vertices, faces }: SolidMesh) {
        const land = vertices.map(vertex => isLand(...latLng(vertex)));
        const neighbours = vertices.map(() => new Set<number>());
        for (const [a, b, c] of faces) {
            neighbours[a].add(b).add(c);
            neighbours[b].add(a).add(c);
            neighbours[c].add(a).add(b);
        }
        const stepsTo = (goal: boolean) => {
            const steps: number[] = land.map(value => (value === goal ? 0 : -1));
            let front = steps.flatMap((value, i) => (value === 0 ? [i] : []));
            for (let step = 1; front.length > 0; step++) {
                const next: number[] = [];
                for (const i of front) {
                    for (const j of neighbours[i]) {
                        if (steps[j] >= 0) continue;
                        steps[j] = step;
                        next.push(j);
                    }
                }
                front = next;
            }
            return steps;
        };
        const toSea = stepsTo(false);
        const toLand = stepsTo(true);
        return land.map((value, i) => (value ? toSea[i] : -toLand[i]));
    }

    /** Maximum spanning tree over the faces (Kruskal), listed from the face at 0°/0° outwards */
    private unfoldOrder(solid: SolidMesh): { faces: HingedFace[]; hinges: Set<string> } {
        const { vertices, faces } = solid;
        const inland = this.inland(solid);

        const edges = [...facesByEdge(faces)].map(([key, [left, right]]) => {
            const [a, b] = key.split(',').map(Number);
            const middle = normalize([vertices[a][0] + vertices[b][0], vertices[a][1] + vertices[b][1], vertices[a][2] + vertices[b][2]]);
            const coast = (inland[a] + inland[b]) / 2;
            const weight = (coast > 0 ? LAND_BONUS + coast : 0) - DISTANCE_WEIGHT * Math.acos(middle[2]);
            return { key, left, right, weight };
        }).sort((x, y) => y.weight - x.weight);

        const group = faces.map((_, f) => f);
        const find = (f: number): number => {
            while (group[f] !== f) f = group[f] = group[group[f]];
            return f;
        };
        const hinged = faces.map(() => [] as number[]);
        const hinges = new Set<string>();
        for (const { key, left, right } of edges) {
            const [a, b] = [find(left), find(right)];
            if (a === b) continue;
            group[a] = b;
            hinges.add(key);
            hinged[left].push(right);
            hinged[right].push(left);
        }

        const front: Vec3 = [0, 0, 1];
        const facing = (f: number) => dot(front, normalize(faces[f].map(v => vertices[v]).reduce((p, q) => sub(p, q.map(c => -c) as Vec3))));
        const root = faces.reduce((best, _, f) => (facing(f) > facing(best) ? f : best), 0);

        const order: HingedFace[] = [];
        const queue = [{ face: root, from: -1, parent: -1 }];
        for (let i = 0; i < queue.length; i++) {
            const { face, from, parent } = queue[i];
            order.push({ corners: faces[face], parent });
            for (const next of hinged[face]) {
                if (next !== from) queue.push({ face: next, from: face, parent: i });
            }
        }
        return { faces: order, hinges };
    }

    place({ open, settle }: Stage, positions: Float32Array, normals: Float32Array) {
        if (settle > 0) {
            this.flight.place(settle, positions, normals);
            return;
        }
        const { tree, maxDepth } = this.hinged;
        this.hinged.place({
            faceted: smooth(ramp(open, 0, 0.5)),
            // The tips of the branches bend outwards first, and the wave runs back to the root
            closed: face => 1 - wave(open, 1 - tree.depth[face] / maxDepth, 0.5),
            turned: smooth(ramp(open, 0, 0.9))
        }, positions, normals);
    }

    pose({ open }: Stage): Vec3 {
        const swing = bump(open);
        return [-0.4 * swing, 0.5 * swing, 0];
    }
}
