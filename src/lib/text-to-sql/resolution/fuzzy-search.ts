import Fuse from 'fuse.js';
import type { Candidate } from '../types';

type SearchItem = {
	id?: string | number;
	value: string;
	searchText: string;
	context?: Record<string, unknown>;
};

export function fuzzySearch(query: string, items: SearchItem[]): Candidate[] {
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
