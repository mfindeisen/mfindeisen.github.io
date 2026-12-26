import { expect, test } from '@playwright/test';
import { fullerWeights } from '../public/src/earth/unfold/shapes/DymaxionShape.js';
import { createShape } from '../public/src/earth/unfold/shapes/index.js';
import { MORPH_STYLES, MorphDeck, RANDOM_MORPH_STYLES, type ProjectionStyle } from '../public/src/earth/unfold/morphStyles.js';
import { RADIUS, type Shape, type Stage } from '../public/src/earth/unfold/Sheet.js';
import { mockMapTiler, openStart, scrollTo, travelToMap } from './helpers.js';

const isProjection = (style: string): style is ProjectionStyle => !['cube-zoom', 'cube-fade', 'classic'].includes(style);
const PROJECTIONS = MORPH_STYLES.filter(isProjection);
/** How much the size of a facet may change on the way into the flat net, for the styles that hardly stretch the surface */
const SIZE_TOLERANCE: [ProjectionStyle, number][] = [
    ['myriad', 0.001],
    ['hexagons', 0.001],
    // A strip as wide as 36° is 1 - cos(18°) too long at its edges, and exact along the middle
    ['peel', 0.051]
];

function place(shape: Shape, stage: Stage) {
    const positions = new Float32Array(shape.sheet.count * 3);
    const normals = new Float32Array(shape.sheet.count * 3);
    shape.place(stage, positions, normals);
    return { positions, normals };
}

function facetAreas(shape: Shape, positions: Float32Array) {
    const { indices } = shape.sheet;
    const areas: number[] = [];
    for (let i = 0; i < indices.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map(n => positions.subarray(indices[i + n] * 3, indices[i + n] * 3 + 3));
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        areas.push(Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2);
    }
    return areas;
}

for (const style of PROJECTIONS) {
    test.describe(style, () => {
        const shape = createShape(style);
        const { sheet } = shape;

        test('starts as the globe', () => {
            const { positions, normals } = place(shape, { open: 0, settle: 0 });
            let worst = 0;
            let worstNormal = 0;
            for (let i = 0; i < sheet.count * 3; i++) {
                worst = Math.max(worst, Math.abs(positions[i] - sheet.directions[i] * RADIUS));
                worstNormal = Math.max(worstNormal, Math.abs(normals[i] - sheet.directions[i]));
            }
            expect(worst).toBeLessThan(1e-4);
            expect(worstNormal).toBeLessThan(1e-4);
        });

        test('ends as the Web Mercator map', () => {
            const { positions, normals } = place(shape, { open: 1, settle: 1 });
            let worst = 0;
            for (let i = 0; i < sheet.count; i++) {
                worst = Math.max(
                    worst,
                    Math.abs(positions[i * 3] - sheet.mercator[i * 2]),
                    Math.abs(positions[i * 3 + 1] - sheet.mercator[i * 2 + 1]),
                    Math.abs(positions[i * 3 + 2]),
                    Math.abs(normals[i * 3 + 2] - 1)
                );
            }
            expect(worst).toBeLessThan(1e-4);
        });

        test('lies flat in between, without a jump into the last act', () => {
            const flat = place(shape, { open: 1, settle: 0 }).positions;
            const next = place(shape, { open: 1, settle: 1e-6 }).positions;
            let depth = 0;
            let jump = 0;
            let reachX = 0;
            let reachY = 0;
            for (let i = 0; i < flat.length; i++) {
                if (i % 3 === 0) reachX = Math.max(reachX, Math.abs(flat[i]));
                if (i % 3 === 1) reachY = Math.max(reachY, Math.abs(flat[i]));
                if (i % 3 === 2) depth = Math.max(depth, Math.abs(flat[i]));
                jump = Math.max(jump, Math.abs(flat[i] - next[i]));
            }
            expect(depth).toBeLessThan(1e-3);
            expect(jump).toBeLessThan(1e-3);
            // The camera frames the net by this size
            expect(reachX).toBeLessThan(shape.flatSize.width / 2 + 0.2);
            expect(reachY).toBeLessThan(shape.flatSize.height / 2 + 0.2);
        });

        test('never tears or produces invalid numbers', () => {
            for (let step = 0; step <= 20; step++) {
                for (const stage of [{ open: step / 20, settle: 0 }, { open: 1, settle: step / 20 }]) {
                    const { positions, normals } = place(shape, stage);
                    expect(positions.every(Number.isFinite)).toBe(true);
                    for (let i = 0; i < sheet.count; i++) {
                        const length = Math.hypot(normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]);
                        if (Math.abs(length - 1) > 1e-3) throw new Error(`Normal ${i} has length ${length} at ${JSON.stringify(stage)}`);
                    }
                }
            }
        });
    });
}

for (const [style, tolerance] of SIZE_TOLERANCE) {
    test(`${style} keeps the size of every facet in the net`, () => {
        const shape = createShape(style);
        const globe = facetAreas(shape, place(shape, { open: 0, settle: 0 }).positions);
        const net = facetAreas(shape, place(shape, { open: 1, settle: 0 }).positions);
        // The hexagons leave a gap of 6 % between each other
        const gap = style === 'hexagons' ? 0.94 ** 2 : 1;
        const largest = Math.max(...globe);
        const worst = globe.reduce((max, area, i) => Math.max(max, Math.abs(net[i] / gap - area) / largest), 0);
        expect(worst).toBeLessThan(tolerance);
    });
}

test('the blossom shows true distances from its centre', () => {
    const shape = createShape('blossom');
    const { positions } = place(shape, { open: 1, settle: 0 });
    const { directions, count, pieces } = shape.sheet;
    let worst = 0;
    for (let i = 0; i < count; i++) {
        // Along the middle of each petal
        const angle = Math.atan2(directions[i * 3 + 1], directions[i * 3]);
        const middle = (pieces[i] + 0.5) * Math.PI / 4;
        if (Math.abs(Math.cos(angle - middle) - 1) > 1e-6) continue;
        const distance = Math.acos(Math.min(Math.max(directions[i * 3 + 2], -1), 1)) * RADIUS;
        worst = Math.max(worst, Math.abs(Math.hypot(positions[i * 3], positions[i * 3 + 1]) - distance));
    }
    expect(worst).toBeLessThan(1e-3);
});

test('the Dymaxion map has a true scale along the edges of its triangles', () => {
    const arc = 2 * Math.asin(Math.sqrt(5 - Math.sqrt(5)) / Math.sqrt(10));
    for (const share of [0, 0.1, 0.25, 0.5, 0.8, 1]) {
        // The point that lies this share of the great circle from corner A to corner B
        const a = Math.sin((1 - share) * arc);
        const b = Math.sin(share * arc);
        const [wa, wb, wc] = fullerWeights([a / (a + b), b / (a + b), 0]);
        expect(wa).toBeCloseTo(1 - share, 9);
        expect(wb).toBeCloseTo(share, 9);
        expect(wc).toBeCloseTo(0, 9);
    }
});

test('the Dymaxion net keeps Antarctica, Australia and Japan in one piece', () => {
    const shape = createShape('dymaxion');
    const { directions, count } = shape.sheet;
    const { positions } = place(shape, { open: 1, settle: 0 });
    const degrees = Math.PI / 180;
    for (const [lat, lng, radius] of [[-90, 0, 18], [-25, 134, 14], [37, 138, 5]]) {
        const centre = [Math.cos(lat * degrees) * Math.sin(lng * degrees), Math.sin(lat * degrees), Math.cos(lat * degrees) * Math.cos(lng * degrees)];
        const near: { angle: number; x: number; y: number }[] = [];
        for (let i = 0; i < count; i++) {
            const cos = directions[i * 3] * centre[0] + directions[i * 3 + 1] * centre[1] + directions[i * 3 + 2] * centre[2];
            const angle = Math.acos(Math.min(cos, 1));
            if (angle < radius * degrees) near.push({ angle, x: positions[i * 3], y: positions[i * 3 + 1] });
        }
        const anchor = near.reduce((best, point) => (point.angle < best.angle ? point : best));
        const reach = Math.max(...near.map(({ x, y }) => Math.hypot(x - anchor.x, y - anchor.y)));
        // A cut would put a part of the continent at least a triangle away
        expect(reach).toBeLessThan((radius * degrees + anchor.angle) * RADIUS * 1.25);
    }
});

test('the last frame lines up with the map to the pixel', async ({ page }) => {
    await mockMapTiler(page);
    await openStart(page, '/?morph=peel');
    const offsets = await page.evaluate(async () => {
        const { app } = window;
        const { map } = await app.loadMap();
        const scene = app.earthScene;
        scene.updateTransformation(0.969);
        scene.advance(0);
        app.renderer.render(scene.scene, scene.camera);

        const mesh = scene.scene.getObjectByName('unfolding-earth')!;
        const { position, aDir } = (mesh as import('three').Mesh).geometry.attributes;
        const point = scene.camera.position.clone();
        const found: number[] = [];
        for (let i = 0; i < position.count; i++) {
            point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).project(scene.camera);
            if (Math.abs(point.x) > 1 || Math.abs(point.y) > 1) continue;
            const lat = Math.asin(aDir.getY(i)) * 180 / Math.PI;
            const lng = Math.atan2(aDir.getX(i), aDir.getZ(i)) * 180 / Math.PI;
            const expected = map!.project([lng, lat]);
            found.push(Math.hypot((point.x + 1) / 2 * window.innerWidth - expected.x, (1 - point.y) / 2 * window.innerHeight - expected.y));
        }
        return found;
    });
    expect(offsets.length).toBeGreaterThan(20);
    expect(Math.max(...offsets)).toBeLessThan(0.5);
});

test('the journey to the map and back works with a net', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await mockMapTiler(page);
    await openStart(page, '/?morph=dymaxion');
    await travelToMap(page);

    const netVisible = () => page.evaluate(() => window.app.earthScene.scene.getObjectByName('unfolding-earth')!.parent!.visible);
    expect(await netVisible()).toBe(true);
    await page.getByRole('button', { name: 'Back to Beginning' }).click();
    await expect.poll(() => page.evaluate(() => window.app.uiManager.phase)).toBe('globe');
    await expect.poll(netVisible).toBe(false);
    expect(errors).toEqual([]);
});

test('the deck deals every style once before it repeats one, and never the same twice in a row', () => {
    for (let run = 0; run < 200; run++) {
        const deck = new MorphDeck();
        const drawn = Array.from({ length: RANDOM_MORPH_STYLES.length * 3 }, () => deck.draw());
        for (let i = 0; i < drawn.length; i += RANDOM_MORPH_STYLES.length) {
            expect(new Set(drawn.slice(i, i + RANDOM_MORPH_STYLES.length)).size).toBe(RANDOM_MORPH_STYLES.length);
        }
        expect(drawn.some((style, i) => style === drawn[i - 1])).toBe(false);
    }
});

test.describe('without a style in the URL', () => {
    const state = (page: import('@playwright/test').Page) => page.evaluate(() => {
        const { geometry, scene, camera, scrollProgress } = window.app.earthScene;
        const nets = scene.children.filter(({ visible, children }) => visible && children[0]?.name === 'unfolding-earth').length;
        return { style: geometry.morphStyle, nets, globe: geometry.spherePlane.visible, cameraZ: camera.position.z, atStart: scrollProgress === 1 };
    });

    test('every return to the start brings another way to unwrap the globe', async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
        await mockMapTiler(page);
        await openStart(page, '/');

        const seen: string[] = [];
        for (let i = 0; i < RANDOM_MORPH_STYLES.length; i++) {
            await scrollTo(page, 0.4);
            await expect.poll(async () => (await state(page)).atStart).toBe(false);
            const { style, nets, globe } = await state(page);
            // Only the net of this style is on screen
            expect({ nets, globe }).toEqual({ nets: style === 'cube-zoom' ? 0 : 1, globe: false });
            seen.push(style);

            await scrollTo(page, 0.2);
            await expect.poll(async () => (await state(page)).style).toBe(style);
            await scrollTo(page, 0);
            await expect.poll(async () => (await state(page)).atStart).toBe(true);
            expect(await state(page)).toMatchObject({ nets: 0, globe: true, cameraZ: 15 });
        }
        expect([...seen].sort()).toEqual([...RANDOM_MORPH_STYLES].sort());
        expect(errors).toEqual([]);
    });

    test('the way back from the map ends with another style', async ({ page }) => {
        await mockMapTiler(page);
        await openStart(page, '/');
        const { style } = await state(page);
        await travelToMap(page);
        expect((await state(page)).style).toBe(style);
        await page.getByRole('button', { name: 'Back to Beginning' }).click();
        await expect.poll(() => page.evaluate(() => window.app.uiManager.phase)).toBe('globe');
        expect((await state(page)).style).not.toBe(style);
    });
});

test('a style in the URL stays', async ({ page }) => {
    await mockMapTiler(page);
    await openStart(page, '/?morph=gores');
    for (let i = 0; i < 3; i++) {
        await scrollTo(page, 0.4);
        await expect.poll(() => page.evaluate(() => window.app.earthScene.scrollProgress)).toBeLessThan(1);
        await scrollTo(page, 0);
        await expect.poll(() => page.evaluate(() => window.app.earthScene.scrollProgress)).toBe(1);
        expect(await page.evaluate(() => window.app.earthScene.geometry.morphStyle)).toBe('gores');
    }
});
