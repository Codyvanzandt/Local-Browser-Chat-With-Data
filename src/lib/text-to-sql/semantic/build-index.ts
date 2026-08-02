import type { SemanticConfig } from '../types';

export function buildSemanticIndex(config: SemanticConfig) {
	return {
		metrics: Object.entries(config.metrics).map(([id, metric]) => ({
			id,
			description: metric.description,
			aliases: metric.aliases
		})),
		mentionTypes: Object.entries(config.dimensions).map(([id, dimension]) => ({
			id,
			description: dimension.description
		}))
	};
}
