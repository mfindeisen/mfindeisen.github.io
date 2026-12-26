import { expect, test } from '@playwright/test';
import { mockMapTiler, openStart, scrollTo } from './helpers.js';

test('the globe starts without errors and without contacting MapTiler', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    const requests = await mockMapTiler(page);

    await openStart(page);
    await expect(page.getByRole('button', { name: 'Portfolio →' })).toBeVisible();
    await page.waitForTimeout(1000);
    expect(requests).toEqual([]);

    await scrollTo(page, 0.2);
    await expect.poll(() => requests.length).toBeGreaterThan(0);
    expect(errors).toEqual([]);
});

test('hidden map controls cannot be reached by keyboard on the start screen', async ({ page }) => {
    await mockMapTiler(page);
    await openStart(page);
    for (let i = 0; i < 12; i++) {
        await page.keyboard.press('Tab');
        expect(await page.evaluate(() => !!document.activeElement?.closest('#map-container'))).toBe(false);
    }
});

test('browser shortcuts do not trigger easter eggs', async ({ page }) => {
    await mockMapTiler(page);
    await openStart(page);
    await page.keyboard.press('Control+c');
    await page.keyboard.press('Meta+f');
    await expect(page.locator('.tooltip')).toHaveCount(0);

    await page.keyboard.press('c');
    await expect(page.locator('.tooltip')).toContainText('Color mode');
});

test('easter eggs stay off while the portfolio is open', async ({ page }) => {
    await mockMapTiler(page);
    await openStart(page);
    await page.keyboard.press('h');
    await expect(page.locator('.egg-help')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.egg-help')).toHaveCount(0);

    await page.getByRole('button', { name: 'Portfolio →' }).click();
    await expect(page.locator('#portfolio-overlay')).toBeVisible();
    await page.keyboard.press('h');
    await page.keyboard.press('f');
    await expect(page.locator('.egg-help, .tooltip')).toHaveCount(0);
});

test('the globe turns at the same speed on every display', async ({ page }) => {
    await mockMapTiler(page);
    await openStart(page);
    const [at60, at120] = await page.evaluate(() => {
        const scene = window.app.earthScene;
        const turn = (fps: number) => {
            const start = scene.currentRotationY;
            for (let i = 0; i < fps; i++) scene.advance(1 / fps);
            return scene.currentRotationY - start;
        };
        return [turn(60), turn(120)];
    });
    expect(at60).toBeGreaterThan(0);
    expect(at120).toBeCloseTo(at60, 6);
});

test('shooting stars draw a trail behind them', async ({ page }) => {
    await mockMapTiler(page);
    await openStart(page);
    const trail = await page.evaluate(() => {
        const stars = window.app.earthScene.shootingStars;
        stars.spawn();
        const star = stars.items[stars.items.length - 1];
        stars.update(0.1, false);
        const end = star.trail.geometry.attributes.position;
        const direction = [end.getX(1), end.getY(1), end.getZ(1)];
        const { x, y, z } = star.velocity;
        return { scale: star.trail.scale.x, behind: direction[0] * x + direction[1] * y + direction[2] * z < 0 };
    });
    expect(trail).toEqual({ scale: 1, behind: true });
});

test.describe('with reduced motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } });

    test('messages are visible and the globe rests', async ({ page }) => {
        await mockMapTiler(page);
        await openStart(page);
        const rotation = () => page.evaluate(() => window.app.earthScene.currentRotationY);
        const before = await rotation();
        await page.waitForTimeout(1000);
        expect(await rotation()).toBe(before);

        await page.evaluate(() => window.app.showTooltip('Hello', 5000));
        await expect(page.locator('.tooltip')).toHaveCSS('opacity', '1');
    });
});

test('without WebGL the portfolio opens directly', async ({ page }) => {
    await page.addInitScript(() => {
        HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto('/');
    await expect(page.locator('#portfolio-overlay')).toBeVisible();
    await expect(page.locator('.tooltip')).toContainText('WebGL');
});
