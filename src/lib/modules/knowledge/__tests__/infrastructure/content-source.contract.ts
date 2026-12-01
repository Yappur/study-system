import { describe, expect, it } from 'vitest';
import type { ContentSource } from '../../application/ports/content-source.port';
import type { PublishedTerritory } from '../../domain/published-territory';
import { sampleTerritory, tid } from '../fixtures';

/**
 * Contrato del puerto ContentSource: lo corren el adaptador real y el de memoria, así ambos
 * se pueden intercambiar sin que los casos de uso noten la diferencia.
 */
export function describeContentSourceContract(
	name: string,
	make: (territories: PublishedTerritory[]) => ContentSource
) {
	describe(`${name} (contrato ContentSource)`, () => {
		const territories = [
			sampleTerritory(),
			sampleTerritory({ id: tid('geometria'), title: 'Geometría', status: 'draft' })
		];

		it('lista todos los territorios con su estado y el archivo publicado', async () => {
			const catalog = await make(territories).getCatalog();
			expect(catalog.ok && catalog.value).toEqual([
				expect.objectContaining({ id: 'aritmetica', status: 'published', title: 'Aritmética' }),
				expect.objectContaining({ id: 'geometria', status: 'draft', title: 'Geometría' })
			]);
			expect(catalog.ok && catalog.value.every((e) => typeof e.file === 'string')).toBe(true);
		});

		it('devuelve el territorio completo', async () => {
			const result = await make(territories).getTerritory(tid('geometria'));
			expect(result.ok && result.value).toEqual(territories[1]);
		});

		it('informa not-found para un territorio que no está en el catálogo', async () => {
			expect(await make(territories).getTerritory(tid('nada'))).toEqual({
				ok: false,
				error: 'not-found'
			});
		});

		it('con un catálogo vacío lista cero territorios', async () => {
			expect(await make([]).getCatalog()).toEqual({ ok: true, value: [] });
		});
	});
}
