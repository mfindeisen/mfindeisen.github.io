import { expect, test } from '@playwright/test';
import { mockMapTiler, openStart, scrollTo, travelToMap } from './helpers.js';

test('the journey leads to the map and back again', async ({ page }) => {
    await mockMapTiler(page);
    await openStart(page);
    await travelToMap(page);
    await expect(page.locator('.place-item')).toHaveCount(49);

    await page.getByRole('button', { name: 'Back to beginning' }).click();
    await expect(page.getByRole('button', { name: 'Scroll to explore' })).toBeVisible();
    await expect(page.locator('.places-list-container')).toBeHidden();

    await travelToMap(page);
});

test('the globe keeps working while MapTiler hangs, and the portfolio opens instead of the map', async ({ page }) => {
    await mockMapTiler(page, 'hangs');
    await openStart(page);
    await scrollTo(page, 0.4);
    await expect.poll(() => page.evaluate(() => window.app.earthScene.scrollProgress)).toBeLessThan(0.7);

    await scrollTo(page, 1);
    await expect(page.locator('.tooltip')).toContainText('Loading the map');
    await expect(page.locator('#portfolio-overlay')).toBeVisible({ timeout: 30_000 });
    expect(await page.evaluate(() => window.app.uiManager.phase)).toBe('globe');
});

test('a failing map also leads to the portfolio', async ({ page }) => {
    await mockMapTiler(page, 'fails');
    await openStart(page);
    await scrollTo(page, 1);
    await expect(page.locator('.tooltip')).toContainText('could not be loaded');
    await expect(page.locator('#portfolio-overlay')).toBeVisible();
});

test('broken map tiles do not take the places away', async ({ page }) => {
    await mockMapTiler(page, 'broken-tiles');
    await openStart(page);
    await travelToMap(page);
    await expect(page.locator('.place-item')).toHaveCount(49);
    await page.getByRole('button', { name: 'Compare August 1968 with today' }).click();
    await expect(page.getByRole('slider')).toBeVisible();
});

test('places and photos can be used with the keyboard alone', async ({ page }) => {
    await mockMapTiler(page);
    await openStart(page);
    await travelToMap(page);

    // Space has to work although the page behind the map is locked
    await page.getByRole('button', { name: /^Erbil Arab Quarter/ }).focus();
    await page.keyboard.press('Space');
    const viewAll = page.getByRole('button', { name: 'View All 16 Photos' });
    await expect(viewAll).toBeVisible();
    await viewAll.focus();
    await page.keyboard.press('Enter');

    const gallery = page.getByRole('dialog', { name: 'Erbil Arab Quarter - Photo Gallery' });
    await expect(gallery.getByRole('button', { name: 'Close' })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    const lastPhoto = gallery.locator('.gallery-photo-item').last();
    await expect(lastPhoto).toBeFocused();

    await page.keyboard.press('Enter');
    const photo = page.getByRole('dialog', { name: 'Erbil Arab Quarter', exact: true });
    await expect(photo.locator('.photo-counter')).toHaveText('16 / 16');
    await expect(photo.locator('.photo-modal-image')).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(photo.locator('.photo-counter')).toHaveText('15 / 16');

    // Back to the same tile, then back to the button in the popup
    await page.keyboard.press('Escape');
    await expect(lastPhoto).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(viewAll).toBeFocused();
});

test('the gallery of all photos filters and leads to a place', async ({ page }) => {
    await mockMapTiler(page);
    await openStart(page);
    await travelToMap(page);
    await page.getByRole('button', { name: 'Browse all photos' }).click();
    const gallery = page.getByRole('dialog', { name: 'All Photos' });
    await expect(gallery.locator('.gallery-photo-item')).toHaveCount(102);

    await expect(gallery.locator('[data-filter]')).toHaveText(['All', 'Photos', '360°']);
    await gallery.getByRole('button', { name: '360°', exact: true }).click();
    const spheres = await gallery.locator('.gallery-photo-item').count();
    expect(spheres).toBeGreaterThan(0);
    expect(spheres).toBeLessThan(102);

    await gallery.getByRole('button', { name: 'Go to place' }).first().click();
    await expect(gallery).toHaveCount(0);
    await expect(page.locator('.place-popup')).toBeVisible();
});

test.describe('360° photos', () => {
    const openSphere = async (page: import('@playwright/test').Page) => {
        await page.getByRole('button', { name: /^Erbil Arab Quarter/ }).click();
        await page.locator('.place-popup .photo-preview').first().click();
    };

    test('open in the viewer', async ({ page }) => {
        await mockMapTiler(page);
        await openStart(page);
        await travelToMap(page);
        await openSphere(page);
        await expect(page.locator('.photosphere-loading')).toBeHidden({ timeout: 25_000 });
        await expect(page.locator('#photosphere-canvas canvas')).toBeVisible();
    });

    test('say so when they cannot be loaded', async ({ page }) => {
        await mockMapTiler(page);
        await page.route(/photos\/erbil_arab_quarter_360/, (route) => route.fulfill({ status: 404 }));
        await openStart(page);
        await travelToMap(page);
        await openSphere(page);
        await expect(page.locator('.photosphere-loading')).toHaveText('Error loading 360° viewer');
    });

    test('leave nothing behind when closed while loading', async ({ page }) => {
        await mockMapTiler(page);
        await openStart(page);
        await travelToMap(page);
        await openSphere(page);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(2000);
        await expect(page.locator('.psv-container')).toHaveCount(0);
        await expect(page.getByRole('dialog')).toHaveCount(0);
    });
});

test('cluster clicks are handled once, also after a second journey', async ({ page }) => {
    await mockMapTiler(page);
    await openStart(page);
    await page.waitForFunction(() => window.app.mapManager || (window.scrollTo(0, 10), false));
    await travelToMap(page);
    await page.getByRole('button', { name: 'Back to beginning' }).click();
    await expect(page.getByRole('button', { name: 'Scroll to explore' })).toBeVisible();
    await travelToMap(page);

    const zooms = await page.evaluate(async () => {
        const map = window.app.mapManager!.map!;
        let calls = 0;
        const easeTo = map.easeTo.bind(map);
        map.easeTo = (...args) => { calls++; return easeTo(...args); };
        const feature = map.queryRenderedFeatures({ layers: ['places-clusters'] })[0];
        const [lng, lat] = (feature.geometry as unknown as { coordinates: [number, number] }).coordinates;
        const { x, y } = map.project([lng, lat]);
        const rect = map.getCanvas().getBoundingClientRect();
        for (const type of ['mousedown', 'mouseup', 'click']) {
            map.getCanvas().dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: rect.left + x, clientY: rect.top + y }));
        }
        await new Promise((resolve) => setTimeout(resolve, 500));
        return calls;
    });
    expect(zooms).toBe(1);
});

test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('the places sheet opens by tapping its title and its button', async ({ page }) => {
        const textures: string[] = [];
        page.on('request', (request) => textures.push(new URL(request.url()).pathname));
        await mockMapTiler(page);
        await openStart(page);
        expect(textures).toContain('/textures/sky/milkyway-3072.webp');
        expect(textures).not.toContain('/textures/sky/milkyway.webp');

        await travelToMap(page);
        const toggle = page.getByRole('button', { name: 'Toggle places list' });
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await page.locator('.places-list-title').tap();
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await toggle.tap();
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
});
