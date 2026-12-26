import { expect, type Page } from '@playwright/test';

type MapTiler = 'ok' | 'hangs' | 'fails' | 'broken-tiles';

const STYLE = {
    version: 8,
    glyphs: 'https://api.maptiler.com/fonts/{fontstack}/{range}.pbf',
    sources: {} as Record<string, unknown>,
    layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#35506b' } }] as unknown[]
};

const STYLE_WITH_TILES = {
    ...STYLE,
    sources: { satellite: { type: 'raster', tiles: ['https://api.maptiler.com/tiles/{z}/{x}/{y}.png'], tileSize: 512 } },
    layers: [...STYLE.layers, { id: 'satellite', type: 'raster', source: 'satellite' }]
};

/**
 * Stands in for MapTiler, so tests need no key, use no quota and can simulate outages.
 * Returns the URLs the page asked for.
 */
export async function mockMapTiler(page: Page, behaviour: MapTiler = 'ok') {
    const requests: string[] = [];
    await page.route('https://api.maptiler.com/**', async (route) => {
        const url = route.request().url();
        requests.push(url);
        const headers = { 'access-control-allow-origin': '*' };

        if (url.includes('style.json')) {
            if (behaviour === 'hangs') return;
            if (behaviour === 'fails') return route.fulfill({ status: 503, headers });
            return route.fulfill({ json: behaviour === 'broken-tiles' ? STYLE_WITH_TILES : STYLE, headers });
        }
        return route.fulfill({ status: url.includes('/tiles/') ? 500 : 200, headers, body: '' });
    });
    return requests;
}

/** Without a fixed morph style the globe unwraps in a random way, and a failure could not be repeated */
export async function openStart(page: Page, url = '/?morph=cube-zoom') {
    await page.goto(url);
    await expect(page.locator('#loader')).toHaveCount(0, { timeout: 30_000 });
}

export async function scrollTo(page: Page, share: number) {
    await page.evaluate((value) => {
        window.scrollTo(0, (document.documentElement.scrollHeight - window.innerHeight) * value);
    }, share);
}

/** Scroll to the end, fly to Erbil and close the portfolio that opens on arrival */
export async function travelToMap(page: Page) {
    await scrollTo(page, 1);
    const portfolio = page.locator('#portfolio-overlay');
    await expect(portfolio).toBeVisible({ timeout: 25_000 });
    // Overlays ignore clicks right after opening
    await page.keyboard.press('Escape');
    await expect(portfolio).toBeHidden();
    await expect(page.locator('.places-list-container')).toBeVisible();
}
