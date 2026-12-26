import * as THREE from 'three';
import { HingeTree, cross, dot, normalize, sub, type HingedFace } from './HingeTree.js';
import { netBounds } from './PieceFlight.js';
import { RADIUS, mix, type Sheet, type Vec3 } from './Sheet.js';

export type HingedPose = {
    /** 0 = round like the globe, 1 = flat faces */
    faceted: number;
    /** How far each hinge is closed, 1 on the solid and 0 in the net */
    closed: (face: number) => number;
    /** 0 = root face where it is on the globe, 1 = facing the viewer with the net centred */
    turned: number;
};

/**
 * The surface of the globe on the faces of a paper model. A vertex sits at `weights` between the three
 * corners of its face. What bulges out of the flat face up to the round globe
 * is kept in the axes of the face and moves along with it.
 */
export class HingedSheet {
    readonly tree: HingeTree;
    readonly maxDepth: number;
    /** The flat net (x, y), centred on the origin */
    readonly net: Float32Array;
    readonly size: { width: number; height: number };
    private bulges: Float32Array;
    private roundNormals: Float32Array;
    private turn: THREE.Quaternion;
    private shift: Vec3 = [0, 0, 0];

    /**
     * @param up direction on the root face that points to the top of the net
     */
    constructor(
        vertices: Vec3[],
        faces: HingedFace[],
        private sheet: Sheet,
        private faceOf: Uint16Array,
        private weights: Float32Array,
        up: Vec3
    ) {
        this.tree = new HingeTree(vertices, faces);
        this.maxDepth = this.tree.depth.reduce((max, depth) => Math.max(max, depth), 1);

        const { count, directions } = sheet;
        this.bulges = new Float32Array(count * 3);
        this.roundNormals = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
            const axes = this.faceAxes(faceOf[i]);
            const round: Vec3 = [directions[i * 3], directions[i * 3 + 1], directions[i * 3 + 2]];
            const bulge = sub(round.map(c => c * RADIUS) as Vec3, this.onFace(i));
            axes.forEach((axis, a) => {
                this.bulges[i * 3 + a] = dot(bulge, axis);
                this.roundNormals[i * 3 + a] = dot(round, axis);
            });
        }

        const out = this.faceAxes(0)[2];
        const right = normalize(cross(up, out));
        const north = cross(out, right);
        this.turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
            new THREE.Vector3(...right), new THREE.Vector3(...north), new THREE.Vector3(...out)
        )).invert();

        const positions = new Float32Array(count * 3);
        this.place({ faceted: 1, closed: () => 0, turned: 1 }, positions, new Float32Array(count * 3));
        this.net = new Float32Array(count * 2);
        for (let i = 0; i < count; i++) {
            this.net[i * 2] = positions[i * 3];
            this.net[i * 2 + 1] = positions[i * 3 + 1];
        }
        const { width, height, x, y } = netBounds(this.net);
        this.size = { width, height };
        this.shift = [-x, -y, -positions[2]];
        for (let i = 0; i < count; i++) {
            this.net[i * 2] -= x;
            this.net[i * 2 + 1] -= y;
        }
    }

    private onFace(i: number): Vec3 {
        const { corners } = this.tree;
        const f = this.faceOf[i] * 9;
        const w = i * 3;
        const at = (c: number) => this.weights[w] * corners[f + c] + this.weights[w + 1] * corners[f + 3 + c] + this.weights[w + 2] * corners[f + 6 + c];
        return [at(0), at(1), at(2)];
    }

    /** Along the first edge, across it, and out of the face */
    private faceAxes(face: number): [Vec3, Vec3, Vec3] {
        const { corners, normals } = this.tree;
        const f = face * 9;
        const along = normalize([corners[f + 3] - corners[f], corners[f + 4] - corners[f + 1], corners[f + 5] - corners[f + 2]]);
        const out: Vec3 = [normals[face * 3], normals[face * 3 + 1], normals[face * 3 + 2]];
        return [along, cross(out, along), out];
    }

    place({ faceted, closed, turned }: HingedPose, positions: Float32Array, normals: Float32Array) {
        const { tree, faceOf, weights, bulges, roundNormals, shift } = this;
        const { count } = this.sheet;
        const { corners } = tree;
        tree.fold(closed);

        const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().slerp(this.turn, turned)).elements;
        const round = 1 - faceted;
        let axes: [Vec3, Vec3, Vec3] | undefined;
        let face = -1;

        for (let i = 0; i < count; i++) {
            if (!axes || faceOf[i] !== face) {
                face = faceOf[i];
                axes = this.faceAxes(face);
            }
            const [a, b, c] = axes;
            const o = i * 3;
            const f = face * 9;
            const wa = weights[o], wb = weights[o + 1], wc = weights[o + 2];
            const ba = bulges[o] * round, bb = bulges[o + 1] * round, bc = bulges[o + 2] * round;
            const x = wa * corners[f] + wb * corners[f + 3] + wc * corners[f + 6] + ba * a[0] + bb * b[0] + bc * c[0];
            const y = wa * corners[f + 1] + wb * corners[f + 4] + wc * corners[f + 7] + ba * a[1] + bb * b[1] + bc * c[1];
            const z = wa * corners[f + 2] + wb * corners[f + 5] + wc * corners[f + 8] + ba * a[2] + bb * b[2] + bc * c[2];
            positions[o] = m[0] * x + m[4] * y + m[8] * z + shift[0] * turned;
            positions[o + 1] = m[1] * x + m[5] * y + m[9] * z + shift[1] * turned;
            positions[o + 2] = m[2] * x + m[6] * y + m[10] * z + shift[2] * turned;

            const na = roundNormals[o] * round, nb = roundNormals[o + 1] * round, nc = mix(1, roundNormals[o + 2], round);
            const length = Math.sqrt(na * na + nb * nb + nc * nc);
            const nx = (na * a[0] + nb * b[0] + nc * c[0]) / length;
            const ny = (na * a[1] + nb * b[1] + nc * c[1]) / length;
            const nz = (na * a[2] + nb * b[2] + nc * c[2]) / length;
            normals[o] = m[0] * nx + m[4] * ny + m[8] * nz;
            normals[o + 1] = m[1] * nx + m[5] * ny + m[9] * nz;
            normals[o + 2] = m[2] * nx + m[6] * ny + m[10] * nz;
        }
    }
}
