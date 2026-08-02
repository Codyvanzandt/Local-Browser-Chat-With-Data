import Fuse from 'fuse.js';
import type {
	Candidate,
	LookupDimensionConfig,
	Resolution,
	SemanticConfig,
	StaticDimensionConfig
} from './types';
import { getLookupRows } from './lookup-cache';

export function normalizeText(value: string) {
	return value
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9\s]/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

export function exactMatch(text: string, values: string[]) {
	const normalized = normalizeText(text);
	return values.some((value) => normalizeText(value) === normalized);
}

export function fuzzySearch(
	query: string,
	items: Array<{
		id?: string | number;
		value: string;
		searchText: string;
		context?: Record<string, unknown>;
	}>
): Candidate[] {
	const fuse = new Fuse(items, {
		keys: ['searchText'],
		includeScore: true,
		ignoreLocation: true,
		threshold: 0.6
	});

	return fuse.search(query).map((result) => ({
		id: result.item.id,
		value: result.item.value,
		score: result.score ?? 1,
		context: result.item.context
	}));
}

export function chooseCandidate(
	text: string,
	type: string,
	candidates: Candidate[],
	maxScore: number,
	minMargin: number
): Resolution {
	const first = candidates[0];
	const second = candidates[1];

	if (!first) return { status: 'unresolved', text, type };

	const margin = (second?.score ?? 1) - first.score;

	if (first.score <= maxScore && margin >= minMargin) {
		return {
			status: 'resolved',
			text,
			type,
			kind: 'value',
			id: first.id,
			value: first.value
		};
	}

	return {
		status: 'ambiguous',
		text,
		type,
		candidates: candidates.slice(0, 3)
	};
}

export function resolveStaticDimension(
	text: string,
	type: string,
	dimension: StaticDimensionConfig
): Resolution {
	if (exactMatch(text, dimension.object_aliases ?? [])) {
		return { status: 'resolved', text, type, kind: 'object' };
	}

	for (const [canonical, aliases] of Object.entries(dimension.source.values)) {
		if (exactMatch(text, [canonical, ...aliases])) {
			return { status: 'resolved', text, type, kind: 'value', value: canonical };
		}
	}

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

export async function resolveMention(
	mention: { text: string; type: string },
	config: SemanticConfig
): Promise<Resolution> {
	const dimension = config.dimensions[mention.type];

	if (!dimension) {
		return { status: 'unresolved', ...mention };
	}

	if (dimension.source.kind === 'static') {
		return resolveStaticDimension(mention.text, mention.type, dimension as StaticDimensionConfig);
	}

	return resolveLookupDimension(mention.text, mention.type, dimension as LookupDimensionConfig);
}
