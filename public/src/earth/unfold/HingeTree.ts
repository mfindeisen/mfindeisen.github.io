import type { Vec3 } from './Sheet.js';

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const normalize = (a: Vec3): Vec3 => {
    const length = Math.hypot(...a) || 1;
    return [a[0] / length, a[1] / length, a[2] / length];
};

export type HingedFace = {
    /** Vertex ids, counter-clockwise as seen from outside */
    corners: [number, number, number];
    /** Index of the face this one hangs on, which has to come earlier in the list. -1 for the root. */
    parent: number;
};

type Hinge = {
    /** Corners of the shared edge in the parent (0..2), in the order of the child's corners */
    fromParent: [number, number];
    /** Which corners of the child lie on the edge, and which one is free */
    onEdge: [number, number];
    free: number;
    /** Free corner relative to the edge: position along it (0..1) and distance from it */
    along: number;
    height: number;
    /** Angle between the two faces on the closed solid */
    angle: number;
};

/** Paper model of a polyhedron: triangles that hang on each other by their edges */
export class HingeTree {
    /** Three corners (x, y, z) and the normal of every face, updated by fold() */
    readonly corners: Float64Array;
    readonly normals: Float64Array;
    /** Number of hinges between a face and the root */
    readonly depth: Uint16Array;
    private hinges: (Hinge | null)[];
    private rootCorners: number[];
    private rootNormal: Vec3;

    constructor(vertices: Vec3[], readonly faces: HingedFace[]) {
        this.corners = new Float64Array(faces.length * 9);
        this.normals = new Float64Array(faces.length * 3);
        this.depth = new Uint16Array(faces.length);

        const faceNormal = ({ corners: [a, b, c] }: HingedFace) =>
            normalize(cross(sub(vertices[b], vertices[a]), sub(vertices[c], vertices[a])));

        this.hinges = faces.map((face, f) => {
            if (face.parent < 0) return null;
            const parent = faces[face.parent];
            this.depth[f] = this.depth[face.parent] + 1;

            const free = face.corners.findIndex(corner => !parent.corners.includes(corner));
            const onEdge: [number, number] = [(free + 1) % 3, (free + 2) % 3];
            const [a, b] = onEdge.map(corner => vertices[face.corners[corner]]);
            const edge = sub(b, a);
            const length = Math.hypot(...edge);
            const toFree = sub(vertices[face.corners[free]], a);
            const along = dot(toFree, edge) / (length * length);
            const height = Math.sqrt(Math.max(dot(toFree, toFree) - (along * length) ** 2, 0));

            const parentNormal = faceNormal(parent);
            const normal = faceNormal(face);
            // Points from the edge away from the parent, in the plane of the parent
            const outward = normalize(cross(parentNormal, edge));
            return {
                fromParent: onEdge.map(corner => parent.corners.indexOf(face.corners[corner])) as [number, number],
                onEdge,
                free,
                along,
                height,
                angle: Math.atan2(dot(normal, outward), dot(normal, parentNormal))
            };
        });

        this.rootCorners = faces[0].corners.flatMap(corner => vertices[corner]);
        this.rootNormal = faceNormal(faces[0]);
        this.fold(() => 1);
    }

    /** Sets how far every hinge is closed: 1 is the solid, 0 lies in the plane of the root */
    fold(closed: (face: number) => number) {
        const { corners, normals, faces, hinges } = this;
        corners.set(this.rootCorners);
        normals.set(this.rootNormal);

        for (let f = 1; f < faces.length; f++) {
            const hinge = hinges[f];
            if (!hinge) continue;
            const p = faces[f].parent;
            const a = p * 9 + hinge.fromParent[0] * 3;
            const b = p * 9 + hinge.fromParent[1] * 3;
            const ax = corners[a], ay = corners[a + 1], az = corners[a + 2];
            const ex = corners[b] - ax, ey = corners[b + 1] - ay, ez = corners[b + 2] - az;
            const nx = normals[p * 3], ny = normals[p * 3 + 1], nz = normals[p * 3 + 2];

            // Outward direction in the plane of the parent
            let ox = ny * ez - nz * ey, oy = nz * ex - nx * ez, oz = nx * ey - ny * ex;
            const length = Math.sqrt(ox * ox + oy * oy + oz * oz);
            ox /= length; oy /= length; oz /= length;

            const angle = hinge.angle * closed(f);
            const c = Math.cos(angle);
            const s = Math.sin(angle);

            const first = f * 9 + hinge.onEdge[0] * 3;
            const second = f * 9 + hinge.onEdge[1] * 3;
            const free = f * 9 + hinge.free * 3;
            corners[first] = ax; corners[first + 1] = ay; corners[first + 2] = az;
            corners[second] = ax + ex; corners[second + 1] = ay + ey; corners[second + 2] = az + ez;
            corners[free] = ax + ex * hinge.along + (ox * c - nx * s) * hinge.height;
            corners[free + 1] = ay + ey * hinge.along + (oy * c - ny * s) * hinge.height;
            corners[free + 2] = az + ez * hinge.along + (oz * c - nz * s) * hinge.height;
            normals[f * 3] = nx * c + ox * s;
            normals[f * 3 + 1] = ny * c + oy * s;
            normals[f * 3 + 2] = nz * c + oz * s;
        }
    }
}
