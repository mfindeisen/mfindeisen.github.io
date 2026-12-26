import * as THREE from 'three';
/**
 * Lighting - Handles all lighting setup and management for the Earth scene
 */
export class Lighting {
    scene: THREE.Scene;
    lights!: { hemi: THREE.HemisphereLight; ambient: THREE.AmbientLight; sun: THREE.DirectionalLight };

    constructor(scene: THREE.Scene) {
        this.scene = scene;
        this.setupLighting();
    }

    /**
     * Setup all lighting for the scene
     */
    setupLighting() {
        // Hemisphere light for natural sky/ground ambient
        const hemi = new THREE.HemisphereLight(0x8fb3ff, 0x0b0b1a, 0.06);
        this.scene.add(hemi);

        // Additional ambient light for flat plane visibility
        const ambient = new THREE.AmbientLight(0x404040, 0.0);
        this.scene.add(ambient);

        // Sun from the right/front a bit above
        const sun = new THREE.DirectionalLight(0xffffff, 6.0);
        sun.position.set(50, 5, 10);
        sun.target.position.set(0, 0, 0);
        this.scene.add(sun);
        this.scene.add(sun.target);
        this.lights = { hemi, ambient, sun };

    }

    /**
     * Update lighting during transformation
     */
    updateTransformation(progress: number) {
        const t = progress; // 0 = sphere, 1 = flat
        
        this.lights.hemi.intensity = 0.06 + t * 0.4;
        this.lights.ambient.intensity = t * 0.6;
    }

    /**
     * Reset lighting to original values
     */
    reset() {
        this.lights.hemi.intensity = 0.06;
        this.lights.ambient.intensity = 0.0;
    }

    /**
     * Remove all lights from scene
     */
    destroy() {
        const { hemi, ambient, sun } = this.lights;
        this.scene.remove(hemi, ambient, sun, sun.target);
    }
}
