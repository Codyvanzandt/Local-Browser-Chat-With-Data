import type { LookupDimensionConfig, Resolution } from '../types';
import { exactMatch } from './exact-match';
import { fuzzySearch } from './fuzzy-search';
import { chooseCandidate } from './choose-candidate';
import { getLookupRows } from './lookup-cache';

export async function resolveLookupDimension(
	text: string,
	type: string,
	dimension: LookupDimensionConfig
): Promise<Resolution> {
	if (exactMatch(text, dimension.object_aliases ?? [])) {
		return { status: 'resolved', text, type, kind: 'object' };
	}

	const thresholds = dimension.resolution ?? {};
	const rows = await getLookupRows(type, dimension);

	return chooseCandidate(
		text,
		type,
		fuzzySearch(text, rows),
		thresholds.max_score ?? 0.4,
		thresholds.min_margin ?? 0.1
	);
}
