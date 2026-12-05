import { expect, type Page, test } from '@playwright/test';

/** Contesta lo que aparezca según su tipo: el test no depende de qué ejercicio toque. */
async function completeStep(page: Page) {
	const article = page.locator('article');
	const type = await article.getAttribute('data-exercise-type');
	const button = (name: string) => page.getByRole('button', { name, exact: true });

	if (type === null) {
		await button('Seguir').click();
		return;
	}
	if (type === 'explain') {
		await article.getByRole('textbox').fill('Mi explicación con mis palabras.');
		await button('Seguir').click();
		for (const box of await article.getByRole('checkbox').all()) await box.check();
		await button('Listo').click();
	} else if (type === 'flashcard') {
		await article.getByText('Creo que sí').click();
		await button('Dar vuelta').click();
		await button('La sabía').click();
		await expect(page.getByRole('status')).toBeVisible();
	} else {
		if (type === 'single_choice') await article.getByRole('radio').first().check();
		if (type === 'numeric') await article.getByLabel('Tu respuesta').fill('1');
		if (type === 'short_text') await article.getByLabel('Tu respuesta').fill('prueba');
		await article.getByText('Creo que sí').click();
		await button('Comprobar').click();
		await expect(page.getByRole('status')).toBeVisible();
	}
	await button('Entendido').click();
}

test('una expedición completa funciona sin red y el progreso queda guardado', async ({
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

	// Bienvenida: se elige el territorio y se llega al mapa.
	await page.getByText('Ejemplo: grados y radianes').click();
	await page.getByRole('button', { name: 'Empezar a explorar' }).click();
	await page.getByRole('button', { name: 'Explorar con Lupi' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ejemplo: grados y radianes');

	// Territorio nuevo: se ofrece el diagnóstico; este test empieza de cero.
	await page.getByRole('link', { name: 'Empiezo de cero' }).click();

	const summary = page.getByRole('heading', { name: '¡Expedición completada!' });
	let steps = 0;
	for (; steps < 30; steps++) {
		const current = page.locator('article').or(summary).first();
		await expect(current).toBeVisible();
		if (await summary.isVisible()) break;
		// Se espera a que el paso anterior salga del DOM: su texto cambia solo cuando carga KaTeX.
		const before = await current.elementHandle();
		await completeStep(page);
		await page.waitForFunction((element) => !element?.isConnected, before);
	}
	await expect(summary).toBeVisible();
	// El territorio de ejemplo tiene pocos ejercicios y las preguntas no se repiten: 3 pasos o más.
	expect(steps).toBeGreaterThanOrEqual(3);

	// Sin red, el mapa y la racha salen del diario guardado en el dispositivo.
	await page.getByRole('link', { name: 'Ver mi mapa' }).click();
	await expect(page.getByRole('button', { name: '1 día' })).toBeVisible();
	await expect(page.getByRole('button', { name: /En curso|Conquistada/ }).first()).toBeVisible();
});
