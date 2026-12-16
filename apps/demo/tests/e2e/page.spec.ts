import { expect, problemsOf, test } from './fixtures';
import { horizontalOverflow, waitForScene } from './helpers';

test.describe('página', () => {
  test('metadatos y estructura básica', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('Astrolabio N.º 7 — Orbe Atelier');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /siete anillos de latón/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /Astrolabio/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
  });

  test('todos los enlaces internos apuntan a algo que existe', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page.locator('a[href^="#"]').evaluateAll((links) =>
      links.map((link) => link.getAttribute('href') ?? ''),
    );
    expect(hrefs.length).toBeGreaterThan(5);
    for (const href of new Set(hrefs)) {
      expect(href.length, `empty anchor ${href}`).toBeGreaterThan(1);
      await expect(page.locator(`[id="${href.slice(1)}"]`), `target of ${href}`).toHaveCount(1);
    }
  });

  test('el enlace de salto lleva el foco al contenido', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Saltar al contenido' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
  });

  test('las secciones aparecen al hacer scroll y no hay desbordamiento', async ({ page }) => {
    await page.goto('/');
    for (const id of ['manifiesto', 'ficha', 'proceso', 'encargo']) {
      await page.evaluate((target) => document.getElementById(target)?.scrollIntoView(), id);
      const heading = page.locator(`#${id} h2`).first();
      await expect(heading).toBeVisible();
      await expect(heading).toHaveCSS('opacity', '1');
    }
    // Counters land on their real values.
    await page.evaluate(() => document.getElementById('ficha')?.scrollIntoView());
    await expect(page.locator('[data-count="2700"]')).toHaveText('2700');
    await expect(page.locator('[data-count="7"]')).toHaveText('7');

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(page.getByRole('contentinfo')).toBeInViewport();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  test('la página 404 existe y su enlace lleva a una portada que funciona', async ({ page }) => {
    const response = await page.goto('/no-existe/');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Esta órbita no existe.');
    await expect(page.locator('html'), 'the app starts on a page without a story too').toHaveAttribute('data-js', 'ready');

    // The 404 itself, and the console line the browser writes for it, are the only problems
    // this page may have. They are removed so that anything else still fails the test.
    const problems = problemsOf(page);
    expect(problems.badResponses).toEqual([expect.stringMatching(/^404 .+\/no-existe\/$/)]);
    expect(problems.console).toEqual([
      'error: Failed to load resource: the server responded with a status of 404 (Not Found)',
    ]);
    problems.badResponses.length = 0;
    problems.console.length = 0;

    // From a page served with status 404, Next.js loads the destination as a new document.
    await page.getByRole('link', { name: 'Volver al inicio' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('La luz, puesta en órbita.');
    await waitForScene(page);
  });

  test('cabeceras de seguridad y CSP estricta', async ({ request }) => {
    const response = await request.get('/');
    const headers = response.headers();
    const csp = headers['content-security-policy'] ?? '';
    const scriptSrc = csp.split(';').find((directive) => directive.trim().startsWith('script-src')) ?? '';

    expect(scriptSrc, 'inline scripts are allowed one by one, by hash').toContain("'sha256-");
    expect(scriptSrc).not.toContain("'unsafe-inline'");
    expect(scriptSrc).not.toContain("'unsafe-eval'");
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['content-encoding'], 'text is served compressed').toMatch(/br|gzip/);
  });

  test('robots.txt y sitemap.xml se generan', async ({ request }) => {
    const robots = await request.get('/robots.txt');
    expect(robots.ok()).toBe(true);
    expect(await robots.text()).toContain('Sitemap:');
    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.ok()).toBe(true);
    expect(await sitemap.text()).toContain('<urlset');
  });
});
