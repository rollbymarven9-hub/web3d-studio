import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { scrollStoryTo, waitForScene } from './helpers';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function violations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.map((node) => node.target.join(' ')),
  }));
}

test.describe('accesibilidad (axe, WCAG 2.2 A y AA)', () => {
  test('historia en modo scroll: primer y último capítulo', async ({ page }) => {
    await page.goto('/');
    await waitForScene(page);
    expect(await violations(page)).toEqual([]);

    await scrollStoryTo(page, 0.92);
    await expect(page.locator('[data-story]')).toHaveAttribute('data-active-chapter', '3');
    await page.waitForTimeout(1200); // let the chapter cross-fade finish before measuring contrast
    expect(await violations(page)).toEqual([]);
  });

  test('resto de la página con todo revelado', async ({ page }) => {
    await page.goto('/');
    for (const id of ['manifiesto', 'ficha', 'proceso', 'encargo']) {
      await page.evaluate((target) => document.getElementById(target)?.scrollIntoView(), id);
      await page.waitForTimeout(700);
    }
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(1800); // reveals and scrubbed word opacity settle
    expect(await violations(page)).toEqual([]);
  });

  test('tamaño de lo que se pulsa: 44 px los controles, 24 px los enlaces de texto', async ({ page }) => {
    await page.goto('/');
    await waitForScene(page); // scroll mode, so the chapter rail is on screen
    const targets = await page.evaluate(() => {
      const measure = (selector: string) =>
        [...document.querySelectorAll<HTMLElement>(selector)]
          .filter((element) => element.getClientRects().length > 0)
          .map((element) => {
            const box = element.getBoundingClientRect();
            const name = (element.getAttribute('aria-label') ?? element.textContent ?? '').trim().slice(0, 40);
            return { name, width: Math.round(box.width), height: Math.round(box.height) };
          });
      return {
        controls: measure('.button, .story-rail button, .finish-option'),
        links: measure('a:not(.button)'),
      };
    });

    expect(targets.controls.length).toBeGreaterThanOrEqual(10);
    for (const control of targets.controls) {
      expect(Math.min(control.width, control.height), `${control.name} (${control.width}×${control.height})`).toBeGreaterThanOrEqual(44);
    }
    // WCAG 2.2, 2.5.8 Target Size (Minimum), level AA.
    expect(targets.links.length).toBeGreaterThanOrEqual(5);
    for (const link of targets.links) {
      expect(Math.min(link.width, link.height), `${link.name} (${link.width}×${link.height})`).toBeGreaterThanOrEqual(24);
    }
  });

  test('modo estático (movimiento reducido)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('[data-story]')).toHaveAttribute('data-mode', 'still');
    expect(await violations(page)).toEqual([]);
  });
});
