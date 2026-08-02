import { normalizeText } from '../../resolution/normalize-text';

const LOOKUP_HINTS = [
	{ type: 'school', patterns: [/\bengineering\b/i, /\bhumanities\b/i, /\bnatural sciences\b/i, /\bsciences\b/i] },
	{
		type: 'department',
		patterns: [
			/\bcomputer science\b/i,
			/\bcomp sci\b/i,
			/\bhistory\b/i,
			/\bchemistry\b/i,
			/\beconomics\b/i,
			/\bbioengineering\b/i
		]
	},
	{
		type: 'faculty',
		patterns: [/\bmichael wong\b/i, /\bsarah chen\b/i, /\bjames park\b/i, /\baisha khan\b/i]
	}
];

export function findMentionsFromLookupHints(question: string, used: Set<string>) {
	const mentions: { text: string; type: string }[] = [];

	for (const hint of LOOKUP_HINTS) {
		for (const pattern of hint.patterns) {
			const match = question.match(pattern);
			if (!match) continue;

			const text = match[0];
			if (used.has(normalizeText(text))) continue;

			mentions.push({ text, type: hint.type });
			used.add(normalizeText(text));
		}
	}

	return mentions;
}
