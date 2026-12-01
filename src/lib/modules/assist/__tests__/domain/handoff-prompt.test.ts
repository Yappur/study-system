import { describe, expect, it } from 'vitest';
import { buildHandoffPrompt } from '../../domain/handoff-prompt';

const base = {
	conceptTitle: 'Radianes',
	objectiveStatement: 'Convierte grados a radianes.',
	exercisePrompt: '¿Cuántos radianes son 90°?'
};

describe('buildHandoffPrompt', () => {
	it('incluye el objetivo, el ejercicio y la instrucción de no dar la respuesta', () => {
		const prompt = buildHandoffPrompt(base);
		expect(prompt).toContain('Radianes');
		expect(prompt).toContain('Convierte grados a radianes.');
		expect(prompt).toContain('> ¿Cuántos radianes son 90°?');
		expect(prompt).toContain('No me des la respuesta');
	});

	it('suma el error típico detectado', () => {
		const prompt = buildHandoffPrompt({
			...base,
			misconception: { description: 'Multiplica por 180/π.', correction: 'Es π/180.' }
		});
		expect(prompt).toContain('Multiplica por 180/π.');
		// La corrección se parece demasiado a la respuesta: no viaja.
		expect(prompt).not.toContain('Es π/180.');
	});

	it('desde una explicación no inventa un ejercicio', () => {
		const { exercisePrompt: _, ...withoutExercise } = base;
		const prompt = buildHandoffPrompt(withoutExercise);
		expect(prompt).toContain('Acabo de leer una explicación');
		expect(prompt).not.toContain('Este es el ejercicio');
	});

	it('si falló sin error reconocido, lo dice sin inventar un diagnóstico', () => {
		expect(buildHandoffPrompt({ ...base, answeredWrong: true })).toContain('me equivoqué');
	});
});
