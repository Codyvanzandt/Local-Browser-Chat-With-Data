import { normalizeText } from './normalize-text';

export function exactMatch(text: string, values: string[]) {
	const normalized = normalizeText(text);
	return values.some((value) => normalizeText(value) === normalized);
}
