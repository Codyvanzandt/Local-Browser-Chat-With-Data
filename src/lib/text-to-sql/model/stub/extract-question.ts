import { normalizeText } from '../../resolution/normalize-text';
import type { Extraction, SemanticConfig } from '../../types';
import { findMetricIdsFromAliases, inferDefaultMetricId } from './metric-selection';
import { findMentionsFromDimensions } from './dimension-mentions';
import { findMentionsFromLookupHints } from './lookup-hints';

export function stubExtractQuestion(question: string, config: SemanticConfig): Extraction {
	const normalizedQuestion = normalizeText(question);
	const metrics = selectMetricIds(question, normalizedQuestion, config);
	const mentions = collectMentions(question, config);
	return { metrics, mentions };
}

function selectMetricIds(question: string, normalizedQuestion: string, config: SemanticConfig) {
	const metrics = findMetricIdsFromAliases(question, config);
	if (metrics.length > 0) return metrics;

	const defaultMetric = inferDefaultMetricId(normalizedQuestion);
	return defaultMetric ? [defaultMetric] : [];
}

function collectMentions(question: string, config: SemanticConfig) {
	const mentions = findMentionsFromDimensions(question, config);
	const used = new Set(mentions.map((mention) => normalizeText(mention.text)));
	return [...mentions, ...findMentionsFromLookupHints(question, used)];
}
