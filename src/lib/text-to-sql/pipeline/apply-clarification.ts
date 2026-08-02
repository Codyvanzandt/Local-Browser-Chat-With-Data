import type { Candidate, Resolution } from '../types';

export function applyClarification(
	resolutions: Resolution[],
	text: string,
	type: string,
	candidate: Candidate
): Resolution[] {
	return resolutions.map((resolution) => {
		if (!isMatchingAmbiguity(resolution, text, type)) return resolution;
		return toResolvedClarification(text, type, candidate);
	});
}

function isMatchingAmbiguity(resolution: Resolution, text: string, type: string) {
	return resolution.status === 'ambiguous' && resolution.text === text && resolution.type === type;
}

function toResolvedClarification(text: string, type: string, candidate: Candidate): Resolution {
	return {
		status: 'resolved',
		text,
		type,
		kind: 'value',
		id: candidate.id,
		value: candidate.value
	};
}
