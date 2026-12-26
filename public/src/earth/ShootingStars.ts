import * as THREE from 'three';

type ShootingStar = {
    group: THREE.Group;
    head: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
    trail: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>;
    velocity: THREE.Vector3;
    travelled: number;
    life: number;
};

const TRAIL_LENGTH = 9;
// Share of the brightness lost per second
const FADE_PER_SECOND = 0.3;
const MAX_DISTANCE = 100;

/**
 * Shooting stars that fly in straight lines, so the trail is a fixed line behind the head
 * that grows to its full length and fades to black at its end.
 */
export class ShootingStars {
    scene: THREE.Scene;
    items: ShootingStar[];
    lastTime: number;
    cooldown: number;

    constructor(scene: THREE.Scene) {
        this.scene = scene;
        this.items = [];
        this.lastTime = 0;
        this.cooldown = 15000;
    }

    /**
     * @param ambient whether shooting stars may appear without being asked for
     */
    update(seconds: number, ambient: boolean) {
        const currentTime = Date.now();

        if (ambient && currentTime - this.lastTime > this.cooldown && Math.random() < 3 * seconds) {
            this.spawn();
            this.lastTime = currentTime;
            this.cooldown = 1000 + Math.random() * 3000;
        }

        for (let i = this.items.length - 1; i >= 0; i--) {
            const item = this.items[i];
            item.group.position.addScaledVector(item.velocity, seconds);
            item.travelled += item.velocity.length() * seconds;
            item.trail.scale.setScalar(Math.min(item.travelled / TRAIL_LENGTH, 1));

            item.life -= FADE_PER_SECOND * seconds;
            item.head.material.opacity = Math.max(item.life, 0);
            item.trail.material.opacity = Math.max(item.life, 0) * 0.9;

            if (item.life <= 0 || item.group.position.length() > MAX_DISTANCE) {
                this.removeAt(i);
            }
        }
    }

    spawn() {
        const angle = Math.random() * Math.PI * 2;
        const distance = 25;
        const targetAngle = angle + Math.PI + (Math.random() - 0.5) * 0.5;
        const speed = 90 + Math.random() * 60;
        const velocity = new THREE.Vector3(
            Math.cos(targetAngle) * speed,
            (Math.random() - 0.5) * 30,
            Math.sin(targetAngle) * speed
        );

        const head = new THREE.Mesh(
            new THREE.SphereGeometry(0.1, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true })
        );

        const tail = velocity.clone().normalize().multiplyScalar(-TRAIL_LENGTH);
        const trailGeometry = new THREE.BufferGeometry();
        trailGeometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, tail.x, tail.y, tail.z], 3));
        trailGeometry.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 0, 0, 0], 3));
        const trail = new THREE.Line(
            trailGeometry,
            new THREE.LineBasicMaterial({
                vertexColors: true,
                transparent: true,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            })
        );
        trail.scale.setScalar(0);

        const group = new THREE.Group();
        group.add(head, trail);
        group.position.set(
            Math.cos(angle) * distance,
            (Math.random() - 0.5) * 15,
            Math.sin(angle) * distance
        );

        this.scene.add(group);
        this.items.push({ group, head, trail, velocity, travelled: 0, life: 1 });
    }

    removeAt(index: number) {
        const { group, head, trail } = this.items[index];
        this.scene.remove(group);
        for (const part of [head, trail]) {
            part.geometry.dispose();
            part.material.dispose();
        }
        this.items.splice(index, 1);
    }

    destroy() {
        while (this.items.length) this.removeAt(this.items.length - 1);
    }
}
