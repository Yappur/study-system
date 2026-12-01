import { expect, test } from '@playwright/test';

test('el diagnóstico inicial despeja zonas del mapa y después da paso a la expedición', async ({
	page
}) => {
	await page.goto('/');
	await page.getByText('Ejemplo: grados y radianes').click();
	await page.getByRole('button', { name: 'Empezar a explorar' }).click();
	await page.getByRole('button', { name: 'Explorar con Lupi' }).click();

	// Territorio sin evidencia: se ofrece el diagnóstico en lugar de «Explorar hoy».
	await expect(page.getByRole('heading', { name: '¿Ya sabés algo de esto?' })).toBeVisible();
	await page.getByRole('link', { name: 'Ya sé algo' }).click();

	const done = page.getByRole('heading', { name: '¡Diagnóstico listo!' });
	const button = (name: string) => page.getByRole('button', { name, exact: true });
	let questions = 0;
	for (; questions < 16; questions++) {
		const current = page.locator('article').or(done).first();
		await expect(current).toBeVisible();
		if (await done.isVisible()) break;

		const article = page.locator('article');
		// Sin pistas: el diagnóstico mide lo que ya se sabe.
		await expect(button('Necesito una pista')).toHaveCount(0);
		const type = await article.getAttribute('data-exercise-type');
		if (type === 'single_choice') await article.getByRole('radio').first().check();
		if (type === 'numeric') await article.getByLabel('Tu respuesta').fill('1');
		if (type === 'short_text') await article.getByLabel('Tu respuesta').fill('prueba');
		await article.getByText('Creo que sí').click();
		await button('Comprobar').click();
		await expect(page.getByRole('status')).toBeVisible();
		await button('Entendido').click();
	}
	await expect(done).toBeVisible();
	expect(questions).toBeGreaterThanOrEqual(1);
	expect(questions).toBeLessThanOrEqual(15);

	// Lo respondido queda en el diario: la oferta desaparece y vuelve la expedición del día.
	await page.getByRole('link', { name: 'Ver mi mapa' }).click();
	await expect(page.getByRole('link', { name: 'Explorar hoy' })).toBeVisible();
	await expect(page.getByRole('button', { name: /En curso/ }).first()).toBeVisible();
});
