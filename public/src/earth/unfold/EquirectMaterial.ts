import * as THREE from 'three';
import { COLOR_GRADE_APPLY_GLSL, NIGHT_EMISSIVE, OCEAN_GLOSS_GLSL, SURFACE_UNIFORMS_GLSL, type SurfaceUniforms, nightLightsGlsl } from '../SurfaceShader.js';

export type SheetUniforms = {
    /** How far the seams are drawn (0..1), and how opaque they are */
    uCut: { value: number };
    uSeam: { value: number };
    /** Colour of the inside of the globe */
    uBackColor: { value: THREE.Color };
    /** Even light on the open sheet, so it stays readable when it turns away from the sun */
    uFill: { value: number };
};

export type EquirectOptions = {
    day: THREE.Texture | null;
    night: THREE.Texture | null;
    surface: SurfaceUniforms;
    transparent?: boolean;
    /** Adds fine seams and a coloured inside. Needs the attributes aEdge and aReveal. */
    sheet?: SheetUniforms;
};

/**
 * Samples the equirectangular texture per pixel from the sphere direction (attribute aDir), so the
 * Earth stays correctly mapped however the surface is cut and bent. Gradients come from
 * whichever u candidate is continuous at this pixel (Tarini's trick), which avoids a
 * mipmap seam at the antimeridian. Only the gradients are selected, never the
 * coordinate, so neighbouring pixels picking different candidates can't blow up mips.
 */
const SAMPLE_GLSL = `
    vec3 eqDir = normalize(vDir);
    float eqU1 = atan(eqDir.x, eqDir.z) / 6.28318530718 + 0.5;
    float eqU2 = fract(eqU1 + 0.5) - 0.5;
    float eqV = 1.0 - acos(clamp(eqDir.y, -1.0, 1.0)) / PI;
    bool eqUseU1 = fwidth(eqU1) <= fwidth(eqU2);
    vec2 eqDx = vec2(eqUseU1 ? dFdx(eqU1) : dFdx(eqU2), dFdx(eqV));
    vec2 eqDy = vec2(eqUseU1 ? dFdy(eqU1) : dFdy(eqU2), dFdy(eqV));
    diffuseColor *= textureGrad(map, vec2(eqU1, eqV), eqDx, eqDy);
`;

// The seams are hairlines printed on the surface, so they take the light of the sun and never glow.
// Widths are in pixels. Where the parts are only a few pixels wide, the lines step back behind the Earth.
const SHEET_SURFACE_GLSL = `
    if (!gl_FrontFacing) {
        // The print shows through the back of the sheet a little
        float ghost = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
        diffuseColor.rgb = uBackColor * (0.75 + ghost * 0.9);
    }

    vec3 seamWidth = max(fwidth(vEdge), vec3(1e-6));
    vec3 seamPx = vEdge / seamWidth;
    float seamLine = 1.0 - smoothstep(0.3, 1.2, min(min(seamPx.x, seamPx.y), seamPx.z));
    float partPx = 1.0 / max(max(seamWidth.x, seamWidth.y), seamWidth.z);
    float seamDrawn = smoothstep(0.0, 0.08, uCut * 1.08 - min(vReveal, 1.0)) * (1.0 - smoothstep(1.0, 1.12, vReveal));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.79, 0.76), seamLine * seamDrawn * smoothstep(4.0, 40.0, partPx) * uSeam);
`;

const SHEET_FILL_GLSL = `
    totalEmissiveRadiance += diffuseColor.rgb * uFill;
`;

export function createEquirectMaterial({ day, night, surface, transparent = false, sheet }: EquirectOptions) {
    const material = new THREE.MeshStandardMaterial({
        map: day,
        emissiveMap: night,
        ...NIGHT_EMISSIVE,
        side: THREE.DoubleSide,
        metalness: 0,
        roughness: 1,
        transparent
    });

    const sheetVaryings = sheet ? 'varying vec3 vEdge;\nvarying float vReveal;' : '';
    const sheetUniforms = sheet
        ? 'uniform float uCut;\nuniform float uSeam;\nuniform vec3 uBackColor;\nuniform float uFill;'
        : '';

    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, surface, sheet);
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>
                attribute vec3 aDir;
                varying vec3 vDir;
                ${sheet ? 'attribute vec3 aEdge;\nattribute float aReveal;' : ''}
                ${sheetVaryings}`)
            .replace('#include <begin_vertex>', `#include <begin_vertex>
                vDir = aDir;
                ${sheet ? 'vEdge = aEdge;\nvReveal = aReveal;' : ''}`);

        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>\nvarying vec3 vDir;\n${sheetVaryings}\n${sheetUniforms}\n${SURFACE_UNIFORMS_GLSL}`)
            .replace('#include <map_fragment>', SAMPLE_GLSL + (sheet ? SHEET_SURFACE_GLSL : ''))
            .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${OCEAN_GLOSS_GLSL}`)
            .replace('#include <emissivemap_fragment>', nightLightsGlsl('textureGrad(emissiveMap, vec2(eqU1, eqV), eqDx, eqDy)') + (sheet ? SHEET_FILL_GLSL : ''))
            .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>\n${COLOR_GRADE_APPLY_GLSL}`);
    };
    // Materials with and without a sheet are otherwise identical to the program cache
    material.customProgramCacheKey = () => (sheet ? 'equirect-sheet' : 'equirect');

    return material;
}
