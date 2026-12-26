import type * as THREE from 'three';

/** What the scene needs to know about a transition from the globe to the map */
export interface EarthUnfold {
    /** The net crossfades into the flat plane at the end, instead of being zoomed into */
    readonly fadesIntoPlane: boolean;
    /** The unfolding moves the camera itself until the view matches the map */
    readonly zoomsIntoMap: boolean;
    update(progress: number): void;
    /** Tilt of the Earth's axis */
    tilt(progress: number): number;
    /** Opacity of the flat plane that replaces the net, 0 while there is only the net */
    fade(progress: number): number;
    cameraZ(progress: number, camera: THREE.PerspectiveCamera): number;
    setRotationY(rotationY: number): void;
    destroy(): void;
}
