import { expect, test } from '@playwright/test';
import { mockMapTiler, openStart } from './helpers.js';

test('the language switch covers portfolio and showcase', async ({ page }) => {
    await mockMapTiler(page);
    await openStart(page);
    const portfolio = page.locator('#portfolio-overlay');
    const showcase = page.locator('#showcase-overlay');

    await page.getByRole('button', { name: 'Showcase →' }).click();
    const english = await showcase.innerText();
    await showcase.getByRole('button', { name: 'DE', exact: true }).click();
    await expect(showcase).toHaveAttribute('lang', 'de');
    await expect(showcase.getByRole('heading', { name: 'Weitere Projekte' })).toBeVisible();
    await expect(portfolio.locator('#portfolio-about h2')).toHaveText('Über mich');

    await showcase.getByRole('button', { name: 'EN', exact: true }).click();
    expect(await showcase.innerText()).toBe(english);
});

test('every translatable text has a German version', async ({ page }) => {
    await mockMapTiler(page);
    await openStart(page);
    const read = () => page.evaluate(() => {
        const texts: Record<string, string | null> = {};
        document.querySelectorAll('[data-i18n], [data-i18n-html]').forEach((el) => {
            texts[el.getAttribute('data-i18n') ?? el.getAttribute('data-i18n-html')!] = el.textContent;
        });
        return texts;
    });
    const english = await read();
    await page.evaluate(() => document.querySelector<HTMLElement>('[data-locale-option="de"]')!.click());
    const german = await read();

    // These read the same in both languages
    const identical = ['portfolio.skillsNav', 'portfolio.skillsTitle', 'portfolio.skillFrontend', 'portfolio.skillGeo', 'portfolio.job1Title'];
    const untranslated = Object.keys(english).filter((key) => english[key] === german[key]);
    expect(untranslated.sort()).toEqual(identical.sort());
});

test('focus stays inside an open overlay and returns to its button', async ({ page }) => {
    await mockMapTiler(page);
    await openStart(page);
    const button = page.getByRole('button', { name: 'Showcase →' });
    await button.click();
    const showcase = page.locator('#showcase-overlay');
    await expect(showcase.getByRole('button', { name: 'Close showcase' })).toBeFocused();

    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    expect(await showcase.evaluate((el) => el.contains(document.activeElement))).toBe(true);

    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
});

test('the showcase video only loads when the showcase opens', async ({ page }) => {
    await mockMapTiler(page);
    const videos: string[] = [];
    page.on('request', (request) => { if (/\.(webm|mp4)/.test(request.url())) videos.push(request.url()); });
    await openStart(page);
    expect(videos).toEqual([]);
    await page.getByRole('button', { name: 'Showcase →' }).click();
    await expect.poll(() => videos.length).toBeGreaterThan(0);
});
