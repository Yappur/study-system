import { expect, test } from '@playwright/test';

test('la página de inicio carga', async ({ page }) => {
	await page.goto('/');

	await expect(page.getByRole('heading', { name: 'Aprendé explorando' })).toBeVisible();
	await expect(page.locator('link[rel="manifest"]')).toHaveCount(1);
});

test('la app y el contenido publicado funcionan sin red', async ({ page, context }) => {
	await page.goto('/');
	await page.evaluate(async () => {
		await navigator.serviceWorker.ready;
	});
	// La primera carga no la controla el service worker; recargar hace que la tome.
	await page.reload();
	await expect
		.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
		.toBe(true);

	await context.setOffline(true);

	await page.reload();
	await expect(page.getByRole('heading', { name: 'Aprendé explorando' })).toBeVisible();

	const catalog = await page.evaluate(async () => {
		const response = await fetch('/content/index.json');
		return (await response.json()) as { id: string }[];
	});
	expect(catalog.map((entry) => entry.id)).toContain('ejemplo-angulos');
});
