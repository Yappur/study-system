import { describe, expect, it } from 'vitest';
import { startingOrder } from '../../domain/starting-order';
import { ordering } from '../fixtures';

describe('startingOrder', () => {
	it('rota los elementos si el contenido los trae ya ordenados', () => {
		expect(startingOrder(ordering())).toEqual(['elegir', 'despejar', 'identificar']);
	});

	it('respeta el orden del contenido cuando no es la solución', () => {
		const exercise = { ...ordering(), correctOrder: ['despejar', 'elegir', 'identificar'] };
		expect(startingOrder(exercise)).toEqual(['identificar', 'elegir', 'despejar']);
	});
});
