import type { Extraction, Resolution, SemanticConfig } from '../types';

export function buildSqlContext(
	extraction: Extraction,
	resolutions: Resolution[],
	config: SemanticConfig
) {
	return {
		metrics: extraction.metrics.map((id) => ({ id, ...config.metrics[id] })),
		mentions: resolutions.filter((item) => item.status === 'resolved'),
		tables: config.tables,
		joins: config.joins
	};
}
