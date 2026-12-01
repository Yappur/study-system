import { expect, type Page, test } from '@playwright/test';

/** Contesta lo que aparezca según su tipo: el test no depende de qué ejercicio toque. */
async function completeStep(page: Page) {
	const article = page.locator('article');
	const next = page.getByRole('button', { name: /^(Seguir|Ver resumen)$/ });
	const type = await article.getAttribute('data-exercise-type');

	if (type === null) {
		await next.click();
		return;
	}
	if (type === 'explain') {
		await article.getByRole('textbox').fill('Mi explicación con mis palabras.');
		await next.click();
		for (const box of await article.getByRole('checkbox').all()) await box.check();
		await page.getByRole('button', { name: 'Listo' }).click();
	} else {
		if (type === 'single_choice') await article.getByRole('radio').first().check();
		if (type === 'numeric') await article.getByLabel('Tu respuesta').fill('1');
		if (type === 'short_text') await article.getByLabel('Tu respuesta').fill('prueba');
		await article.getByText('Creo que sí').click();
		await page.getByRole('button', { name: 'Responder' }).click();
		await expect(page.getByRole('status')).toBeVisible();
	}
	await next.click();
}

test('una sesión completa funciona sin red y el progreso queda guardado', async ({
	page,
	context
}) => {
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

	await page.goto('/study');
	await page.getByRole('button', { name: 'Empezar' }).click();

	const summary = page.getByRole('heading', { name: 'Sesión terminada' });
	let answeredSteps = 0;
	for (; answeredSteps < 30; answeredSteps++) {
		await expect(page.locator('article').or(summary).first()).toBeVisible();
		if (await summary.isVisible()) break;
		const counter = (await page.getByText(/^Paso \d+ de \d+$/).textContent())?.trim() ?? '';
		await completeStep(page);
		await expect(page.getByText(counter, { exact: true })).toBeHidden();
	}
	await expect(summary).toBeVisible();
	expect(answeredSteps).toBeGreaterThan(3);
	await expect(page.getByText('Qué cambió en tu mapa')).toBeVisible();

	// Recarga sin red: la racha sale del diario guardado en el dispositivo.
	await page.goto('/');
	await expect(page.getByText('Días de racha: 1')).toBeVisible();

	// Una página nunca visitada con red también abre.
	await page.goto('/map/ejemplo-angulos');
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Mapa:');
	await expect(page.locator('[data-state="progress"]').first()).toBeVisible();
});
