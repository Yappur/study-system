import type { Checker } from './checker';

/** Autoevaluación: la tarjeta cuenta como acierto si el usuario dice que la sabía. */
export const flashcardChecker: Checker<'flashcard'> = (_item, answer) => ({ correct: answer.knew });
