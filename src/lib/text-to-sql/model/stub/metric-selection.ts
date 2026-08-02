import { normalizeText } from '../../resolution/normalize-text';
import type { SemanticConfig } from '../../types';

export function findMetricIdsFromAliases(question: string, config: SemanticConfig) {
	const normalizedQuestion = normalizeText(question);
	const metrics: string[] = [];

	for (const [id, metric] of Object.entries(config.metrics)) {
		for (const alias of metric.aliases) {
			if (normalizedQuestion.includes(normalizeText(alias)) && !metrics.includes(id)) {
				metrics.push(id);
				break;
			}
		}
	}

	return metrics;
}

export function inferDefaultMetricId(normalizedQuestion: string) {
	if (/\bhow many\b|\bcount\b|\bnumber of\b/.test(normalizedQuestion)) return 'faculty_count';
	if (/\btop\b|\bbest\b|\bperform/.test(normalizedQuestion)) return 'sri_percentile';
	return null;
}
