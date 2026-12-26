import * as THREE from 'three';
import { CubeUnfold } from './CubeUnfold.js';
import type { EarthUnfold } from './unfold/EarthUnfold.js';
import { MapUnfold } from './unfold/MapUnfold.js';
import { MorphDeck, getRequestedMorphStyle, type MorphStyle } from './unfold/morphStyles.js';
import { createShape } from './unfold/shapes/index.js';
import { MathUtils } from '../utils/MathUtils.js';
import { isSmallOrTouchScreen } from '../utils/device.js';
import { COLOR_GRADE_APPLY_GLSL, COLOR_GRADE_GLSL, NIGHT_EMISSIVE, OCEAN_GLOSS_GLSL, SURFACE_UNIFORMS_GLSL, type SurfaceUniforms, nightLightsGlsl } from './SurfaceShader.js';

const CLOUD_OPACITY = 0.9;
// Progress at which the clouds come back over the flat plane that replaced the net
const CLOUD_RETURN = 0.82;

// Many phone GPUs cap textures at 4096 px, so small screens get the half-resolution maps
const SMALL_SCREEN = isSmallOrTouchScreen();
const EARTH_DAY_TEXTURE = SMALL_SCREEN ? 'textures/earth-day-2700.webp' : 'textures/earth-day-5400.webp';
const CLOUD_TEXTURE = SMALL_SCREEN ? 'textures/clouds-2048.webp' : 'textures/Clouds.webp';

// Living oceans collapse into dark basins; land shifts toward rust and ash
const DEAD_GRADE_MATRIX = [
    0.40, 0.28, 0.04,
    0.18, 0.22, 0.03,
    0.06, 0.05, 0.045
];
const DEAD_GRADE_OFFSET = [0.025, 0.01, 0.0];
const IDENTITY_GRADE = [1, 0, 0, 0, 1, 0, 0, 0, 1];

const EARTH_RADIUS = 2.5;
const CLOUD_RADIUS = 2.52;

/**
 * Flat 2:1 map plane whose first morph target is a sphere, so an influence of 1 shows the globe
 */
function createMorphPlane(radius: number): THREE.PlaneGeometry {
    const geometry = new THREE.PlaneGeometry(Math.PI * 5, Math.PI * 2.5, 128, 64);
    const uvs = geometry.attributes.uv;
    const positions: number[] = [];
    const normals: number[] = [];
    const point = new THREE.Vector3();

    for (let i = 0; i < uvs.count; i++) {
        point.setFromSphericalCoords(radius, Math.PI * (1 - uvs.getY(i)), Math.PI * (uvs.getX(i) - 0.5) * 2);
        positions.push(point.x, point.y, point.z);
        point.normalize();
        normals.push(point.x, point.y, point.z);
    }

    geometry.morphAttributes.position = [new THREE.Float32BufferAttribute(positions, 3)];
    geometry.morphAttributes.normal = [new THREE.Float32BufferAttribute(normals, 3)];
    return geometry;
}

/** 1 = sphere, 0 = flat map */
function setSphereInfluence(mesh: THREE.Mesh, value: number) {
    if (mesh.morphTargetInfluences) mesh.morphTargetInfluences[0] = value;
}

/**
 * Geometry - Handles Earth geometry creation and morphing
 */
export class Geometry {
    scene: THREE.Scene;
    spherePlane!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
    cloudLayer!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
    atmosphere!: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
    /** Cuts the globe open and turns it into the map. The classic morph does without. */
    unfold: EarthUnfold | null;
    morphStyle: MorphStyle;
    /** The style after this one, or null if the URL asks for a single style */
    private nextMorphStyle: MorphStyle | null;
    private morphDeck = new MorphDeck();
    /** Building a net takes up to a few hundred milliseconds, so each one is kept */
    private unfolds = new Map<MorphStyle, EarthUnfold | null>();
    surfaceUniforms: SurfaceUniforms;
    vitality: number;
    flash: number;
    baseGrade: { m: number[]; o: number[] };

    constructor(scene: THREE.Scene) {
        this.scene = scene;
        this.vitality = 1;
        this.flash = 0;
        this.baseGrade = { m: IDENTITY_GRADE.slice(), o: [0, 0, 0] };
        // uSurfaceFx fades night lights and ocean gloss out while the globe flattens into the map.
        // uVitality does the same when the planet dies, and uFlash is the last burst of light.
        this.surfaceUniforms = {
            uSunDirView: { value: new THREE.Vector3(1, 0, 0) },
            uSurfaceFx: { value: 1 },
            uVitality: { value: 1 },
            uFlash: { value: 0 },
            uColorMatrix: { value: new THREE.Matrix3() },
            uColorOffset: { value: new THREE.Vector3() }
        };
        this.createMorphingGeometry();
        this.createAtmosphere();
        this.createCloudLayer();

        const requested = getRequestedMorphStyle();
        this.morphStyle = requested ?? this.morphDeck.draw();
        this.nextMorphStyle = requested ? null : this.morphDeck.draw();
        this.unfold = this.getUnfold(this.morphStyle);
    }

    private getUnfold(style: MorphStyle): EarthUnfold | null {
        let unfold = this.unfolds.get(style);
        if (unfold === undefined) {
            unfold = this.createUnfold(style);
            this.unfolds.set(style, unfold);
        }
        return unfold;
    }

    private createUnfold(style: MorphStyle): EarthUnfold | null {
        const { map, emissiveMap } = this.spherePlane.material;
        if (style === 'classic') return null;
        if (style === 'cube-zoom' || style === 'cube-fade') {
            return new CubeUnfold(this.scene, map, style, emissiveMap, this.surfaceUniforms);
        }
        return new MapUnfold(this.scene, createShape(style), map, emissiveMap, this.surfaceUniforms);
    }

    /** Build the net of the next journey ahead of time. Does nothing if it is there already. */
    prepareNextUnfold() {
        if (this.nextMorphStyle) this.getUnfold(this.nextMorphStyle);
    }

    /** Switch to the next random style. Only the closed globe looks the same in all of them. */
    changeUnfold() {
        if (!this.nextMorphStyle) return;
        this.unfold?.update(0);
        this.morphStyle = this.nextMorphStyle;
        this.nextMorphStyle = this.morphDeck.draw();
        this.unfold = this.getUnfold(this.morphStyle);
    }

    /**
     * Create morphing geometry for Earth
     */
    createMorphingGeometry() {
        const planeGeom = createMorphPlane(EARTH_RADIUS);
        const loader = new THREE.TextureLoader();
        const earthTexture = loader.load(
            EARTH_DAY_TEXTURE,
            undefined,
            undefined,
            (e) => console.error('Earth texture load error', e)
        );
        earthTexture.colorSpace = THREE.SRGBColorSpace;
        earthTexture.minFilter = THREE.LinearMipmapLinearFilter;
        earthTexture.magFilter = THREE.LinearFilter;

        const nightTexture = loader.load(
            'textures/earth-night.webp',
            undefined,
            undefined,
            (e) => console.error('Night texture load error', e)
        );
        nightTexture.colorSpace = THREE.SRGBColorSpace;
        nightTexture.minFilter = THREE.LinearMipmapLinearFilter;
        nightTexture.magFilter = THREE.LinearFilter;

        const mat = new THREE.MeshStandardMaterial({
            map: earthTexture,
            emissiveMap: nightTexture,
            ...NIGHT_EMISSIVE,
            side: THREE.DoubleSide,
            metalness: 0,
            roughness: 1
        });

        mat.onBeforeCompile = (shader) => {
            Object.assign(shader.uniforms, this.surfaceUniforms);
            shader.fragmentShader = shader.fragmentShader
                .replace('#include <common>', `#include <common>\n${SURFACE_UNIFORMS_GLSL}`)
                .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${OCEAN_GLOSS_GLSL}`)
                .replace('#include <emissivemap_fragment>', nightLightsGlsl('texture2D( emissiveMap, vEmissiveMapUv )'))
                .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>\n${COLOR_GRADE_APPLY_GLSL}`);
        };

        this.spherePlane = new THREE.Mesh(planeGeom, mat);
        this.spherePlane.castShadow = false;
        this.spherePlane.receiveShadow = false;
        this.spherePlane.rotation.z = THREE.MathUtils.degToRad(23.5);
        setSphereInfluence(this.spherePlane, 1);
        this.spherePlane.renderOrder = 0;

        this.scene.add(this.spherePlane);
    }

    /**
     * Create atmosphere
     */
    createAtmosphere() {
        const atmosphereVertexShader = `
            varying vec3 vNormal;
            void main() {
                vNormal = normalize( normalMatrix * normal );
                gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
            }
        `;

        const atmosphereFragmentShader = `
            uniform vec3 uSunDirView;
            uniform mat3 uColorMatrix;
            uniform vec3 uColorOffset;
            uniform float uVitality;
            uniform float uFlash;
            varying vec3 vNormal;
            void main() {
                float intensity = pow( 0.6 - dot( vNormal, vec3( 0, 0, 1.0 ) ), 2.0 );
                intensity = max(intensity, 0.0);
                float sunDot = dot( vNormal, uSunDirView );
                float day = smoothstep( -0.3, 0.4, sunDot );
                float twilight = smoothstep( -0.3, 0.0, sunDot ) * ( 1.0 - smoothstep( 0.0, 0.35, sunDot ) );
                vec3 color = mix( vec3( 0.3, 0.6, 1.0 ), vec3( 1.0, 0.55, 0.3 ), twilight * 0.5 );
                color = uColorMatrix * color + uColorOffset;
                color = mix( color, vec3( 1.0, 0.98, 0.92 ), uFlash );
                float shell = intensity * mix( 0.12, 1.0, day );
                float presence = max( uVitality, uFlash * 0.95 );
                gl_FragColor = vec4( color, 0.4 ) * shell * presence;
            }
        `;

        const atmosphereGeom = new THREE.SphereGeometry(2.8, 32, 32);
        const atmosphereMaterial = new THREE.ShaderMaterial({
            uniforms: {
                uSunDirView: this.surfaceUniforms.uSunDirView,
                uColorMatrix: this.surfaceUniforms.uColorMatrix,
                uColorOffset: this.surfaceUniforms.uColorOffset,
                uVitality: this.surfaceUniforms.uVitality,
                uFlash: this.surfaceUniforms.uFlash
            },
            vertexShader: atmosphereVertexShader,
            fragmentShader: atmosphereFragmentShader,
            side: THREE.BackSide,
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false
        });

        this.atmosphere = new THREE.Mesh(atmosphereGeom, atmosphereMaterial);
        this.atmosphere.rotation.z = THREE.MathUtils.degToRad(23.5);
        this.atmosphere.position.set(0, 0, 0);

        this.scene.add(this.atmosphere);
    }

    /**
     * Create cloud layer
     */
    createCloudLayer() {
        const cloudPlaneGeom = createMorphPlane(CLOUD_RADIUS);
        const loader = new THREE.TextureLoader();
        const cloudTexture = loader.load(
            CLOUD_TEXTURE,
            undefined,
            undefined,
            (e) => console.error('Cloud texture load error', e)
        );
        cloudTexture.minFilter = THREE.LinearMipmapLinearFilter;
        cloudTexture.magFilter = THREE.LinearFilter;

        // Clouds.webp has no alpha channel, so its brightness drives the coverage
        const cloudMaterial = new THREE.MeshStandardMaterial({
            color: 0xf4f6fa,
            alphaMap: cloudTexture,
            transparent: true,
            opacity: CLOUD_OPACITY,
            side: THREE.FrontSide,
            metalness: 0,
            roughness: 1.0,
            alphaTest: 0.02,
            depthWrite: false,
            depthTest: true,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1
        });

        cloudMaterial.onBeforeCompile = (shader) => {
            shader.uniforms.uColorMatrix = this.surfaceUniforms.uColorMatrix;
            shader.uniforms.uColorOffset = this.surfaceUniforms.uColorOffset;
            shader.uniforms.uVitality = this.surfaceUniforms.uVitality;
            shader.fragmentShader = shader.fragmentShader
                .replace('#include <common>', `#include <common>\n${COLOR_GRADE_GLSL}\nuniform float uVitality;`)
                .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>\n${COLOR_GRADE_APPLY_GLSL}\ngl_FragColor.a *= uVitality;`);
        };

        this.cloudLayer = new THREE.Mesh(cloudPlaneGeom, cloudMaterial);
        this.cloudLayer.rotation.z = THREE.MathUtils.degToRad(23.5);
        this.cloudLayer.position.set(0, 0, 0.02);
        this.cloudLayer.renderOrder = 1;
        setSphereInfluence(this.cloudLayer, 1);

        this.scene.add(this.cloudLayer);
    }

    /**
     * Update transformation based on progress
     */
    updateTransformation(progress: number) {
        this.surfaceUniforms.uSurfaceFx.value = 1 - MathUtils.clamp(progress / 0.15, 0, 1);

        if (this.unfold) {
            this.updateUnfold(this.unfold, progress);
            if (this.atmosphere) {
                this.atmosphere.visible = progress === 0;
            }
            this.updateTilt(progress);
            return;
        }

        // Convert progress to scrollProgress
        const scrollProgress = 1 - progress;
        setSphereInfluence(this.spherePlane, scrollProgress);

        // Update cloud layer
        setSphereInfluence(this.cloudLayer, scrollProgress);
        this.updateCloudLayerScaling(progress);

        // Update atmosphere visibility
        if (this.atmosphere) {
            this.atmosphere.visible = progress === 0;
        }

        // Update tilt
        this.updateTilt(progress);
    }

    /**
     * Transition through a net. The regular plane mesh is shown as the sphere at rest and, if the
     * net fades into it at the end, again as the flat map.
     */
    updateUnfold(unfold: EarthUnfold, progress: number) {
        const fade = unfold.fade(progress);
        unfold.update(progress);

        this.spherePlane.visible = progress === 0 || fade > 0;
        if (this.spherePlane.visible) {
            setSphereInfluence(this.spherePlane, progress === 0 ? 1 : 0);
            this.setPlaneOpacity(progress === 0 ? 1 : fade);
        }

        if (fade === 1) {
            this.cloudLayer.visible = true;
            setSphereInfluence(this.cloudLayer, 0);
            this.updateCloudLayerScaling(progress);
            this.cloudLayer.material.opacity *= MathUtils.clamp((progress - CLOUD_RETURN) / 0.06, 0, 1);
        } else {
            const opacity = CLOUD_OPACITY * (1 - MathUtils.clamp(progress / 0.08, 0, 1));
            setSphereInfluence(this.cloudLayer, 1);
            this.cloudLayer.scale.setScalar(1);
            this.cloudLayer.position.z = 0.02;
            this.cloudLayer.material.opacity = opacity;
            this.cloudLayer.visible = opacity > 0;
        }
    }

    setPlaneOpacity(opacity: number) {
        const material = this.spherePlane.material;
        const transparent = opacity < 1;
        material.opacity = opacity;
        if (material.transparent !== transparent) {
            material.transparent = transparent;
            material.needsUpdate = true;
        }
    }

    /**
     * Update cloud layer scaling during transformation
     */
    updateCloudLayerScaling(progress: number) {
        const earthScale = this.spherePlane.scale.x;

        if (progress > 0) {
            const cloudScale = (2.5 * earthScale * 1.02) / 2.52;
            this.cloudLayer.scale.setScalar(cloudScale);

            let cloudZOffset = 0.02 + (progress * 0.01);

            if (progress > 0.9) {
                const flythroughProgress = (progress - 0.9) / 0.1;
                const flythroughMultiplier = 1 + (flythroughProgress * 25);
                cloudZOffset += (flythroughProgress * flythroughMultiplier * 2.5);

                const flythroughScale = 1 + (flythroughProgress * 1.2);
                const enhancedCloudScale = cloudScale * flythroughScale;
                this.cloudLayer.scale.setScalar(enhancedCloudScale);

                const fadeStart = 0.4;
                if (progress > 0.9 + (fadeStart * 0.1)) {
                    const fadeProgress = (progress - (0.9 + fadeStart * 0.1)) / (0.1 * (1 - fadeStart));
                    const fadeOpacity = Math.max(0, CLOUD_OPACITY * (1 - fadeProgress));
                    this.cloudLayer.material.opacity = fadeOpacity;
                } else {
                    this.cloudLayer.material.opacity = CLOUD_OPACITY;
                }
            } else {
                this.cloudLayer.material.opacity = CLOUD_OPACITY;
            }

            this.cloudLayer.position.z = cloudZOffset;
        } else {
            this.cloudLayer.scale.setScalar(earthScale);
            this.cloudLayer.position.z = 0.02;
        }
    }

    /**
     * Update tilt during transformation
     */
    updateTilt(progress: number) {
        const scrollProgress = 1 - progress;
        let targetTilt = scrollProgress * THREE.MathUtils.degToRad(23.5);

        if (this.unfold) {
            targetTilt = this.unfold.tilt(progress);
        }

        if (progress > 0.85) {
            targetTilt = 0;
            this.spherePlane.rotation.y = 0;
        }

        this.spherePlane.rotation.z = targetTilt;

        if (this.atmosphere) {
            this.atmosphere.rotation.z = targetTilt;
        }

        if (this.cloudLayer) {
            this.cloudLayer.rotation.z = targetTilt;
        }
    }

    /**
     * Update rotation
     */
    updateRotation(rotationY: number, cloudRotationY: number, isTransforming: boolean) {
        this.spherePlane.rotation.y = rotationY;
        this.unfold?.setRotationY(rotationY);

        if (this.atmosphere) {
            this.atmosphere.rotation.y = rotationY;
        }

        if (this.cloudLayer) {
            if (isTransforming) {
                this.cloudLayer.rotation.y = rotationY;
            } else {
                this.cloudLayer.rotation.y = cloudRotationY;
            }
        }
    }

    /**
     * Update the sun direction (in view space) used by night lights, ocean gloss and atmosphere
     */
    updateSunDirection(sunPosition: THREE.Vector3, camera: THREE.Camera) {
        this.surfaceUniforms.uSunDirView.value
            .copy(sunPosition)
            .normalize()
            .transformDirection(camera.matrixWorldInverse);
    }

    setColorGrade(matrix: number[], offset: number[]) {
        this.baseGrade = { m: matrix.slice(), o: offset.slice() };
        this.applyColorGrade();
    }

    /**
     * 1 is a living Earth. 0 is a barren one. Flash is a short white-out on the way down.
     */
    setEpochVisual(vitality: number, flash: number) {
        this.vitality = vitality;
        this.flash = flash;
        this.surfaceUniforms.uVitality.value = vitality;
        this.surfaceUniforms.uFlash.value = flash;
        this.applyColorGrade();
    }

    applyColorGrade() {
        const living = this.vitality;
        const dead = 1 - living;
        const baseM = this.baseGrade.m;
        const baseO = this.baseGrade.o;
        const m = baseM.map((value, i) => value * living + DEAD_GRADE_MATRIX[i] * dead);
        const o = baseO.map((value, i) => value * living + DEAD_GRADE_OFFSET[i] * dead);
        const boost = this.flash * 0.48;
        this.surfaceUniforms.uColorMatrix.value.set(
            m[0], m[1], m[2],
            m[3], m[4], m[5],
            m[6], m[7], m[8]
        );
        this.surfaceUniforms.uColorOffset.value.set(o[0] + boost, o[1] + boost, o[2] + boost * 0.92);
    }

    /**
     * Destroy geometry
     */
    destroy() {
        if (this.spherePlane) {
            this.scene.remove(this.spherePlane);
            this.spherePlane.geometry.dispose();
            this.spherePlane.material.dispose();
        }

        if (this.cloudLayer) {
            this.scene.remove(this.cloudLayer);
            this.cloudLayer.geometry.dispose();
            this.cloudLayer.material.dispose();
        }

        if (this.atmosphere) {
            this.scene.remove(this.atmosphere);
            this.atmosphere.geometry.dispose();
            this.atmosphere.material.dispose();
        }

        this.unfolds.forEach(unfold => unfold?.destroy());
        this.unfolds.clear();
    }
}
