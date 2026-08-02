export type MetricConfig = {
	description: string;
	aliases: string[];
	source?: { table: string; column: string };
	expression?: string;
	direction?: 'higher_is_better' | 'lower_is_better';
	grain?: string[];
	rules?: string[];
};

export type StaticDimensionConfig = {
	description: string;
	object_aliases?: string[];
	source: {
		kind: 'static';
		table: string;
		column: string;
		values: Record<string, string[]>;
	};
	resolution?: { max_score?: number; min_margin?: number };
};

export type LookupDimensionConfig = {
	description: string;
	object_aliases?: string[];
	source: {
		kind: 'lookup';
		table: string;
		id_column: string;
		label_column: string;
		search_columns: string[];
		context_columns?: string[];
	};
	resolution?: { max_score?: number; min_margin?: number };
};

export type SemanticConfig = {
	version: number;
	tables: Record<string, { table: string; grain?: string[] }>;
	joins: { from: string; to: string }[];
	metrics: Record<string, MetricConfig>;
	dimensions: Record<string, StaticDimensionConfig | LookupDimensionConfig>;
};

export type Extraction = {
	metrics: string[];
	mentions: { text: string; type: string }[];
};

export type Candidate = {
	id?: string | number;
	value: string;
	score: number;
	context?: Record<string, unknown>;
};

export type Resolution =
	| {
			status: 'resolved';
			text: string;
			type: string;
			kind: 'object' | 'value';
			id?: string | number;
			value?: string;
	  }
	| { status: 'ambiguous'; text: string; type: string; candidates: Candidate[] }
	| { status: 'unresolved'; text: string; type: string };

export type PendingQuestion = {
	question: string;
	extraction: Extraction;
	resolutions: Resolution[];
};

export type PipelineResult =
	| {
			status: 'needs_clarification';
			question: string;
			extraction: Extraction;
			resolutions: Resolution[];
			ambiguities: Resolution[];
	  }
	| { status: 'unresolved'; unresolved: Resolution[] }
	| { status: 'sql_error'; sql: string; errors: string[] }
	| {
			status: 'complete';
			sql: string;
			result: Record<string, unknown>[];
			answer: string;
	  };

export type SqlContext = {
	metrics: Array<{ id: string } & MetricConfig>;
	mentions: Resolution[];
	tables: SemanticConfig['tables'];
	joins: SemanticConfig['joins'];
};
