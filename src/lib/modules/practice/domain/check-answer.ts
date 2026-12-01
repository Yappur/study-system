import type { Answer, CheckResult, Feedback, Verdict } from './answer';
import { runChecker } from './checkers';
import type { PracticeItem } from './exercise';

/** Corrección determinista y local: nunca toca la red ni usa IA (AGENTS.md, regla 6). */
export function checkAnswer(item: PracticeItem, answer: Answer): CheckResult {
	const verdict = runChecker(item, answer);
	return { ...verdict, feedback: feedbackFor(item, verdict) };
}

function feedbackFor(item: PracticeItem, verdict: Verdict): Feedback {
	if (verdict.correct) return { kind: 'correct' };
	const misconception = item.misconceptions.find((m) => m.id === verdict.misconceptionId);
	return misconception ? { kind: 'misconception', misconception } : { kind: 'incorrect' };
}
