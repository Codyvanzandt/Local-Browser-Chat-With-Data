import type { Candidate, Resolution } from '../types';

export function chooseCandidate(
	text: string,
	type: string,
	candidates: Candidate[],
	maxScore: number,
	minMargin: number
): Resolution {
	const first = candidates[0];
	const second = candidates[1];

	if (!first) return { status: 'unresolved', text, type };

	const margin = (second?.score ?? 1) - first.score;

	if (first.score <= maxScore && margin >= minMargin) {
		return {
			status: 'resolved',
			text,
			type,
			kind: 'value',
			id: first.id,
			value: first.value
		};
	}

	return {
		status: 'ambiguous',
		text,
		type,
		candidates: candidates.slice(0, 3)
	};
}
