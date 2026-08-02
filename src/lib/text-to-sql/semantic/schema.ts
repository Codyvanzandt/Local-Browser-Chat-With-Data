import { z } from 'zod';

const resolutionSchema = z
	.object({
		max_score: z.number().min(0).max(1).optional(),
		min_margin: z.number().min(0).max(1).optional()
	})
	.optional();

const metricSchema = z
	.object({
		description: z.string(),
		aliases: z.array(z.string()),
		source: z.object({ table: z.string(), column: z.string() }).optional(),
		expression: z.string().optional(),
		direction: z.enum(['higher_is_better', 'lower_is_better']).optional(),
		grain: z.array(z.string()).optional(),
		rules: z.array(z.string()).optional()
	})
	.refine((metric) => metric.source || metric.expression, {
		message: 'A metric requires either source or expression'
	});

const staticDimensionSchema = z.object({
	description: z.string(),
	object_aliases: z.array(z.string()).optional(),
	source: z.object({
		kind: z.literal('static'),
		table: z.string(),
		column: z.string(),
		values: z.record(z.string(), z.array(z.string()))
	}),
	resolution: resolutionSchema
});

const lookupDimensionSchema = z.object({
	description: z.string(),
	object_aliases: z.array(z.string()).optional(),
	source: z.object({
		kind: z.literal('lookup'),
		table: z.string(),
		id_column: z.string(),
		label_column: z.string(),
		search_columns: z.array(z.string()).min(1),
		context_columns: z.array(z.string()).optional()
	}),
	resolution: resolutionSchema
});

export const semanticConfigSchema = z.object({
	version: z.literal(1),
	tables: z.record(
		z.string(),
		z.object({
			table: z.string(),
			grain: z.array(z.string()).optional()
		})
	),
	joins: z.array(z.object({ from: z.string(), to: z.string() })),
	metrics: z.record(z.string(), metricSchema),
	dimensions: z.record(z.string(), z.union([staticDimensionSchema, lookupDimensionSchema]))
});

export const extractionSchema = z.object({
	metrics: z.array(z.string()),
	mentions: z.array(z.object({ text: z.string(), type: z.string() }))
});
