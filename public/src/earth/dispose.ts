import * as THREE from 'three';

/** For Object3D.traverse(): frees the GPU resources of a mesh with a single material */
export function disposeMesh(object: THREE.Object3D) {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    (object.material as THREE.Material).dispose();
}
