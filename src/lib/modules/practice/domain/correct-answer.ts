import type { PracticeItem } from './exercise';

/**
 * La respuesta correcta en texto, para mostrarla después de un error. null en la explicación
 * libre: ahí la referencia es la checklist, no una respuesta.
 */
export function correctAnswerText(item: PracticeItem): string | null {
	const { exercise } = item;
	switch (exercise.type) {
		case 'single_choice':
			return exercise.options.find((o) => o.id === exercise.correctOptionId)?.text ?? null;
		case 'numeric': {
			if (!item.variant) return null;
			const value = String(item.variant.answer).replace('.', ',');
			return exercise.unit ? `${value} ${exercise.unit}` : value;
		}
		case 'short_text':
			return exercise.acceptedAnswers[0] ?? null;
		case 'ordering': {
			const text = new Map(exercise.items.map((i) => [i.id, i.text]));
			return exercise.correctOrder.map((id) => text.get(id) ?? id).join(' → ');
		}
		case 'explain':
			return null;
	}
}
