import { cross, dot, normalize, sub } from './HingeTree.js';
import type { Vec3 } from './Sheet.js';

export type SolidMesh = { vertices: Vec3[]; faces: [number, number, number][] };

/** Puts the corners of a triangle in counter-clockwise order as seen from outside */
export function facingOut(vertices: Vec3[], [a, b, c]: [number, number, number]): [number, number, number] {
    const normal = cross(sub(vertices[b], vertices[a]), sub(vertices[c], vertices[a]));
    return dot(normal, vertices[a]) > 0 ? [a, b, c] : [a, c, b];
}

/** Regular icosahedron on the unit sphere */
function icosahedron(): SolidMesh {
    const g = (1 + Math.sqrt(5)) / 2;
    const vertices = ([
        [-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0],
        [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g],
        [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]
    ] as Vec3[]).map(normalize);
    const faces: [number, number, number][] = [
        [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
        [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
        [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
        [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
    ];
    return { vertices, faces: faces.map(face => facingOut(vertices, face)) };
}

/** Icosahedron whose faces are split into four, `level` times, with all vertices on the unit sphere */
export function geodesicSphere(level: number): SolidMesh {
    let { vertices, faces } = icosahedron();
    for (let n = 0; n < level; n++) {
        const middles = new Map<string, number>();
        const next = vertices.slice();
        const middle = (a: number, b: number) => {
            const key = a < b ? `${a},${b}` : `${b},${a}`;
            let id = middles.get(key);
            if (id === undefined) {
                const [p, q] = [vertices[a], vertices[b]];
                id = next.push(normalize([p[0] + q[0], p[1] + q[1], p[2] + q[2]])) - 1;
                middles.set(key, id);
            }
            return id;
        };
        faces = faces.flatMap(([a, b, c]): [number, number, number][] => {
            const [ab, bc, ca] = [middle(a, b), middle(b, c), middle(c, a)];
            return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]];
        });
        vertices = next;
    }
    return { vertices, faces };
}

/** Pairs of faces that share an edge, by the key "smaller vertex,larger vertex" */
export function facesByEdge(faces: [number, number, number][]) {
    const edges = new Map<string, number[]>();
    faces.forEach((face, f) => {
        for (let i = 0; i < 3; i++) {
            const key = edgeKey(face[i], face[(i + 1) % 3]);
            const list = edges.get(key);
            if (list) list.push(f);
            else edges.set(key, [f]);
        }
    });
    return edges;
}

export const edgeKey = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
