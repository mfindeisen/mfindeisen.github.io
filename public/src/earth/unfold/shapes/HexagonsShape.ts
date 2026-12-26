import * as THREE from 'three';
import { normalize } from '../HingeTree.js';
import { geodesicSphere } from '../icosahedron.js';
import { RADIUS, SheetBuilder, bump, direction, latLng, mix, ramp, smooth, unwrapLngs, wave, type Shape, type Stage, type Vec3 } from '../Sheet.js';

/** Level 4 has 2,562 tiles: 2,550 hexagons and the twelve pentagons no such ball can do without */
const LEVEL = 4;
const SPREAD = 1.1;

/**
 * The globe as a Goldberg polyhedron whose tiles swarm out and line up on the map. They land at their
 * Mercator positions but in their true size, so the gaps show how much the projection exaggerates
 * towards the poles. Then every tile grows until the gaps are closed.
 */
export class HexagonsShape implements Shape {
    readonly insideColor = 0x2a313f;
    readonly flatSize = { width: 2 * Math.PI * RADIUS, height: 2 * Math.PI * RADIUS };
    readonly sheet;

    /** Per vertex: position in the axes of its tile (east, north, up), on the globe and on the map */
    private local: Float32Array;
    private onMap: Float32Array;

    /** Per tile: centre on the globe and on the map, place in the wave, latitude, and how it tumbles */
    private tiles: { from: Vec3; to: [number, number]; order: number; lat: number; scatter: number; axis: THREE.Vector3; turn: THREE.Quaternion }[] = [];
    private firstVertex: number[] = [];

    constructor() {
        const { vertices, faces } = geodesicSphere(LEVEL);
        const around = vertices.map(() => [] as { next: number; previous: number; centre: Vec3 }[]);
        for (const [a, b, c] of faces) {
            const centre = normalize([0, 1, 2].map(axis => vertices[a][axis] + vertices[b][axis] + vertices[c][axis]) as Vec3);
            around[a].push({ previous: b, next: c, centre });
            around[b].push({ previous: c, next: a, centre });
            around[c].push({ previous: a, next: b, centre });
        }

        const builder = new SheetBuilder();
        const local: number[] = [];
        vertices.forEach((centre, tile) => {
            // The corners of a tile are the centres of the faces around a vertex, in order
            const ring = [around[tile][0]];
            while (ring.length < around[tile].length) {
                const last = ring[ring.length - 1];
                const following = around[tile].find(face => face.previous === last.next);
                if (!following) break;
                ring.push(following);
            }
            const points = [centre, ...ring.map(face => face.centre)];
            const places = points.map(latLng);
            const lngs = unwrapLngs(places.map(([, lng]) => lng));

            const [lat, lng] = places[0];
            const east: Vec3 = [Math.cos(lng), 0, -Math.sin(lng)];
            const north: Vec3 = [-Math.sin(lat) * Math.sin(lng), Math.cos(lat), -Math.sin(lat) * Math.cos(lng)];
            const up = direction(lat, lng);
            const reveal = 0.95 * (1 - centre[1]) / 2;

            this.firstVertex.push(builder.count);
            points.forEach((point, i) => {
                builder.vertex(places[i][0], lngs[i], { edge: [i === 0 ? 1 : 0, 1, 1], reveal, piece: tile });
                for (const axis of [east, north, up]) {
                    local.push(axis.reduce((sum, c, n) => sum + c * (point[n] - centre[n]), 0) * RADIUS);
                }
            });
            const first = this.firstVertex[tile];
            for (let i = 1; i <= ring.length; i++) builder.triangle(first, first + i, first + i % ring.length + 1);

            const scatter = (tile * 0.61803398875) % 1;
            this.tiles.push({
                from: centre.map(c => c * RADIUS) as Vec3,
                to: [0, 0],
                // The front opens first and shows the inside of the far side
                order: mix(Math.acos(Math.min(centre[2], 1)) / Math.PI, scatter, 0.18),
                lat,
                scatter,
                axis: new THREE.Vector3(Math.cos(scatter * 40), Math.sin(scatter * 40), 0),
                turn: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
                    new THREE.Vector3(...east), new THREE.Vector3(...north), new THREE.Vector3(...up)
                ))
            });
        });
        this.firstVertex.push(builder.count);
        this.sheet = builder.build();
        this.local = new Float32Array(local);

        this.onMap = new Float32Array(this.sheet.count * 2);
        this.tiles.forEach((tile, t) => {
            const first = this.firstVertex[t];
            tile.to = [this.sheet.mercator[first * 2], this.sheet.mercator[first * 2 + 1]];
            for (let i = first; i < this.firstVertex[t + 1]; i++) {
                this.onMap[i * 2] = this.sheet.mercator[i * 2] - tile.to[0];
                this.onMap[i * 2 + 1] = this.sheet.mercator[i * 2 + 1] - tile.to[1];
            }
        });
    }

    place({ open, settle }: Stage, positions: Float32Array, normals: Float32Array) {
        const flat = new THREE.Quaternion();
        const turn = new THREE.Quaternion();
        const tumble = new THREE.Quaternion();
        const matrix = new THREE.Matrix4();

        this.tiles.forEach((tile, t) => {
            const flight = wave(open, tile.order, SPREAD);
            const swarm = bump(flight);
            const grow = wave(settle, Math.abs(tile.lat) / (Math.PI / 2), 0.6);

            // Out of the globe, around the line of sight in a wide swirl, and down onto the map
            const swirl = swarm * (0.7 + 0.9 * tile.scatter);
            const burst = 1 + swarm * (0.25 + 0.5 * tile.scatter);
            const x = mix(tile.from[0], tile.to[0], flight) * burst;
            const y = mix(tile.from[1], tile.to[1], flight) * burst;
            const cx = x * Math.cos(swirl) - y * Math.sin(swirl);
            const cy = x * Math.sin(swirl) + y * Math.cos(swirl);
            const cz = tile.from[2] * (1 - flight) + swarm * (0.4 + 2.6 * tile.scatter);

            turn.copy(tile.turn).slerp(flat, flight);
            tumble.setFromAxisAngle(tile.axis, 2 * Math.PI * smooth(flight));
            const m = matrix.makeRotationFromQuaternion(turn.multiply(tumble)).elements;
            // A hairline between the tiles that closes when they grow
            const size = 1 - 0.06 * smooth(ramp(open, 0, 0.3)) * (1 - grow);

            for (let i = this.firstVertex[t]; i < this.firstVertex[t + 1]; i++) {
                const o = i * 3;
                const lx = mix(this.local[o] * size, this.onMap[i * 2], grow);
                const ly = mix(this.local[o + 1] * size, this.onMap[i * 2 + 1], grow);
                const lz = this.local[o + 2] * (1 - flight);
                positions[o] = cx + m[0] * lx + m[4] * ly + m[8] * lz;
                positions[o + 1] = cy + m[1] * lx + m[5] * ly + m[9] * lz;
                positions[o + 2] = cz + m[2] * lx + m[6] * ly + m[10] * lz;

                // Slightly rounded as long as the tile is part of the globe
                const nx = this.local[o] / RADIUS * (1 - flight);
                const ny = this.local[o + 1] / RADIUS * (1 - flight);
                const nz = 1 + this.local[o + 2] / RADIUS * (1 - flight);
                const length = Math.hypot(nx, ny, nz);
                normals[o] = (m[0] * nx + m[4] * ny + m[8] * nz) / length;
                normals[o + 1] = (m[1] * nx + m[5] * ny + m[9] * nz) / length;
                normals[o + 2] = (m[2] * nx + m[6] * ny + m[10] * nz) / length;
            }
        });
    }
}
