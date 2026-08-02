import type { Resolution, StaticDimensionConfig } from '../types';
import { exactMatch } from './exact-match';
import { fuzzySearch } from './fuzzy-search';
import { chooseCandidate } from './choose-candidate';

export function resolveStaticDimension(
	text: string,
	type: string,
	dimension: StaticDimensionConfig
): Resolution {
	if (matchesObjectAlias(text, dimension)) {
		return { status: 'resolved', text, type, kind: 'object' };
	}

	const exactValue = findExactStaticValue(text, dimension);
	if (exactValue) {
		return { status: 'resolved', text, type, kind: 'value', value: exactValue };
	}

	return resolveStaticValueByFuzzySearch(text, type, dimension);
}

function matchesObjectAlias(text: string, dimension: StaticDimensionConfig) {
	return exactMatch(text, dimension.object_aliases ?? []);
}

function findExactStaticValue(text: string, dimension: StaticDimensionConfig) {
	for (const [canonical, aliases] of Object.entries(dimension.source.values)) {
		if (exactMatch(text, [canonical, ...aliases])) return canonical;
	}
	return null;
}

function resolveStaticValueByFuzzySearch(
	text: string,
	type: string,
	dimension: StaticDimensionConfig
): Resolution {
	const items = Object.entries(dimension.source.values).map(([canonical, aliases]) => ({
		value: canonical,
		searchText: [canonical, ...aliases].join(' ')
	}));
	const thresholds = dimension.resolution ?? {};

	return chooseCandidate(
		text,
		type,
		fuzzySearch(text, items),
		thresholds.max_score ?? 0.25,
		thresholds.min_margin ?? 0.1
	);
}
