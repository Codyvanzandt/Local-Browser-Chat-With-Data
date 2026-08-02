export const extractionResponseSchema = {
	type: 'object',
	properties: {
		metrics: {
			type: 'array',
			items: { type: 'string' }
		},
		mentions: {
			type: 'array',
			items: {
				type: 'object',
				properties: {
					text: { type: 'string' },
					type: { type: 'string' }
				},
				required: ['text', 'type']
			}
		}
	},
	required: ['metrics', 'mentions']
};
