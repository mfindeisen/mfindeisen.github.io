import * as THREE from 'three';
import { MathUtils } from '../../utils/MathUtils.js';
import { MAP_START_ZOOM, mapHandoffProgress } from '../../map/handoff.js';
import type { SurfaceUniforms } from '../SurfaceShader.js';
import { createEquirectMaterial, type SheetUniforms } from './EquirectMaterial.js';
import type { EarthUnfold } from './EarthUnfold.js';
import { RADIUS, bump, ramp, smooth, type Shape, type Stage } from './Sheet.js';

const TILT = Math.PI * 23.5 / 180;
const CAMERA_START_Z = 15;
const FRAME_MARGIN = 1.12;
/** Extra distance while the net is tilted and its near side would leave the screen */
const OPENING_ROOM = 0.3;
/** Light on the flat map next to the low sun */
const FILL_LIGHT = 0.42;
const SEAM_OPACITY = 0.26;
const MAP_TILE_SIZE = 512;

/**
 * Scroll progress of the three acts: the seams are drawn on the globe, the net opens and lies
 * flat for a moment, then it settles into the Mercator projection while the camera zooms in.
 */
const CUT = [0.01, 0.2] as const;
const OPEN = [0.13, 0.6] as const;
const SETTLE_START = 0.65;
const ZOOM_START = 0.7;
/** The map is complete this long before the real one starts to fade in */
const SETTLE_LEAD = 0.03;

/**
 * Unfolds the globe with one of the shapes in shapes/. All of them end in the exact Web Mercator
 * map, seen from the distance at which its scale equals the start view of the MapLibre map.
 */
export class MapUnfold implements EarthUnfold {
    readonly fadesIntoPlane = false;
    readonly zoomsIntoMap = true;
    readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
    private rig = new THREE.Group();
    private uniforms: SheetUniforms;

    constructor(
        private scene: THREE.Scene,
        readonly shape: Shape,
        day: THREE.Texture | null,
        night: THREE.Texture | null,
        surface: SurfaceUniforms
    ) {
        this.uniforms = {
            uCut: { value: 0 },
            uSeam: { value: 0 },
            uBackColor: { value: new THREE.Color(shape.insideColor) },
            uFill: { value: 0 }
        };

        const { sheet } = shape;
        const geometry = new THREE.BufferGeometry();
        const dynamic = () => new THREE.BufferAttribute(new Float32Array(sheet.count * 3), 3).setUsage(THREE.DynamicDrawUsage);
        geometry.setAttribute('position', dynamic());
        geometry.setAttribute('normal', dynamic());
        geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(sheet.count * 2), 2));
        geometry.setAttribute('aDir', new THREE.BufferAttribute(sheet.directions, 3));
        geometry.setAttribute('aEdge', new THREE.BufferAttribute(sheet.edges, 3));
        geometry.setAttribute('aReveal', new THREE.BufferAttribute(sheet.reveal, 1));
        geometry.setIndex(new THREE.BufferAttribute(sheet.indices, 1));

        this.mesh = new THREE.Mesh(geometry, createEquirectMaterial({ day, night, surface, sheet: this.uniforms }));
        this.mesh.name = 'unfolding-earth';
        // The surface changes its extent all the time, and it is always on screen anyway
        this.mesh.frustumCulled = false;
        this.rig.visible = false;
        this.rig.add(this.mesh);
        this.scene.add(this.rig);
    }

    stage(progress: number): Stage {
        return {
            open: ramp(progress, ...OPEN),
            settle: ramp(progress, SETTLE_START, mapHandoffProgress() - SETTLE_LEAD)
        };
    }

    tilt(progress: number) {
        return TILT * (1 - smooth(ramp(progress, 0, 0.3)));
    }

    fade() {
        return 0;
    }

    /** Distance at which the map plane has the scale of the MapLibre map at its start zoom */
    mapMatchDistance(camera: THREE.PerspectiveCamera) {
        const pixelsPerRadian = MAP_TILE_SIZE * Math.pow(2, MAP_START_ZOOM) / (2 * Math.PI);
        const visibleHeight = (window.innerHeight / pixelsPerRadian) * RADIUS;
        return visibleHeight / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    }

    /** Distance at which the whole flat net is on screen */
    private frameDistance(camera: THREE.PerspectiveCamera) {
        const { width, height } = this.shape.flatSize;
        const halfHeight = Math.max(height, width / camera.aspect) / 2 * FRAME_MARGIN;
        return halfHeight / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    }

    cameraZ(progress: number, camera: THREE.PerspectiveCamera) {
        const frameZ = this.frameDistance(camera);
        if (progress <= ZOOM_START) {
            const { open } = this.stage(progress);
            const room = 1 + OPENING_ROOM * bump(ramp(open, 0.15, 1));
            return MathUtils.lerp(CAMERA_START_Z, frameZ, smooth(ramp(open, 0, 0.7))) * room;
        }
        // An exponential zoom has a constant perceived speed
        const zoom = MathUtils.easeInOutCubic(ramp(progress, ZOOM_START, mapHandoffProgress()));
        return frameZ * Math.pow(this.mapMatchDistance(camera) / frameZ, zoom);
    }

    update(progress: number) {
        this.rig.visible = progress > 0;
        if (!this.rig.visible) return;

        const stage = this.stage(progress);
        const { position, normal } = this.mesh.geometry.attributes;
        this.shape.place(stage, position.array as Float32Array, normal.array as Float32Array);
        position.needsUpdate = true;
        normal.needsUpdate = true;

        const [x, y, z] = this.shape.pose?.(stage) ?? [0, 0, 0];
        this.rig.rotation.set(x, y, z);
        this.mesh.rotation.z = this.tilt(progress);

        // Once the net is open its outline speaks for itself, so the seams step back and are gone before the map appears
        this.uniforms.uCut.value = ramp(progress, ...CUT);
        this.uniforms.uSeam.value = SEAM_OPACITY * (1 - 0.6 * smooth(stage.open)) * (1 - smooth(ramp(stage.settle, 0, 0.6)));
        this.uniforms.uFill.value = FILL_LIGHT * smooth(ramp(stage.open, 0, 0.6));
    }

    setRotationY(rotationY: number) {
        this.mesh.rotation.y = rotationY;
    }

    destroy() {
        this.scene.remove(this.rig);
        this.mesh.geometry.dispose();
        this.mesh.material.dispose();
    }
}
