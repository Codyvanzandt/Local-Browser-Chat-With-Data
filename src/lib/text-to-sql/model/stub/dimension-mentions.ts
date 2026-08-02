import { normalizeText } from '../../resolution/normalize-text';
import type { SemanticConfig } from '../../types';

export function findMentionsFromDimensions(question: string, config: SemanticConfig) {
	const normalizedQuestion = normalizeText(question);
	const mentions: { text: string; type: string }[] = [];
	const used = new Set<string>();

	for (const [type, dimension] of Object.entries(config.dimensions)) {
		addObjectAliasMentions(question, normalizedQuestion, type, dimension.object_aliases ?? [], mentions, used);
		if (dimension.source.kind === 'static') {
			addStaticValueMentions(question, normalizedQuestion, type, dimension.source.values, mentions, used);
		}
	}

	return mentions;
}

function addObjectAliasMentions(
	question: string,
	normalizedQuestion: string,
	type: string,
	aliases: string[],
	mentions: { text: string; type: string }[],
	used: Set<string>
) {
	for (const alias of aliases) {
		const normalizedAlias = normalizeText(alias);
		if (!normalizedAlias || used.has(normalizedAlias)) continue;
		if (!new RegExp(`\\b${normalizedAlias}\\b`).test(normalizedQuestion)) continue;

		const original = question.match(new RegExp(alias, 'i'))?.[0] ?? alias;
		mentions.push({ text: original, type });
		used.add(normalizedAlias);
	}
}

function addStaticValueMentions(
	question: string,
	normalizedQuestion: string,
	type: string,
	values: Record<string, string[]>,
	mentions: { text: string; type: string }[],
	used: Set<string>
) {
	for (const [canonical, aliases] of Object.entries(values)) {
		for (const alias of [canonical, ...aliases]) {
			const normalizedAlias = normalizeText(alias);
			if (!normalizedAlias || used.has(normalizedAlias) || normalizedAlias.length < 3) continue;
			if (!new RegExp(`\\b${normalizedAlias}\\b`).test(normalizedQuestion)) continue;

			const original =
				question.match(new RegExp(alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'))?.[0] ?? alias;
			mentions.push({ text: original, type });
			used.add(normalizedAlias);
			break;
		}
	}
}
