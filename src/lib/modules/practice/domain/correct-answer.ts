import type { Answer } from './answer';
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
		case 'flashcard':
			return exercise.back;
		case 'explain':
			return null;
	}
}

/** Lo que respondió el usuario, en texto, para mostrarlo tachado junto a la correcta. */
export function givenAnswerText(item: PracticeItem, answer: Answer): string | null {
	const { exercise } = item;
	if (answer.type === 'single_choice' && exercise.type === 'single_choice') {
		return exercise.options.find((o) => o.id === answer.optionId)?.text ?? null;
	}
	if (answer.type === 'numeric') {
		const unit = exercise.type === 'numeric' ? exercise.unit : undefined;
		return unit ? `${answer.value.trim()} ${unit}` : answer.value.trim();
	}
	if (answer.type === 'short_text') return answer.text.trim();
	if (answer.type === 'ordering' && exercise.type === 'ordering') {
		const text = new Map(exercise.items.map((i) => [i.id, i.text]));
		return answer.order.map((id) => text.get(id) ?? id).join(' → ');
	}
	return null;
}
