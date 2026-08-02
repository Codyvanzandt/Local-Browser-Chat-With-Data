import type {
	LookupDimensionConfig,
	Resolution,
	SemanticConfig,
	StaticDimensionConfig
} from '../types';
import { resolveStaticDimension } from './resolve-static-dimension';
import { resolveLookupDimension } from './resolve-lookup-dimension';

export async function resolveMention(
	mention: { text: string; type: string },
	config: SemanticConfig
): Promise<Resolution> {
	const dimension = config.dimensions[mention.type];
	if (!dimension) return { status: 'unresolved', ...mention };

	if (dimension.source.kind === 'static') {
		return resolveStaticDimension(mention.text, mention.type, dimension as StaticDimensionConfig);
	}

	return resolveLookupDimension(mention.text, mention.type, dimension as LookupDimensionConfig);
}
