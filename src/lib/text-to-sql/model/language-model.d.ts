type LanguageModelAvailability =
	| 'unavailable'
	| 'downloadable'
	| 'downloading'
	| 'available';

type LanguageModelRole = 'system' | 'user' | 'assistant';

interface LanguageModelMessage {
	role: LanguageModelRole;
	content: string;
}

interface LanguageModelExpected {
	type: 'text' | 'image' | 'audio';
	languages?: string[];
}

interface LanguageModelDownloadProgressEvent extends Event {
	readonly loaded: number;
}

interface LanguageModelMonitor extends EventTarget {
	addEventListener(
		type: 'downloadprogress',
		listener: (event: LanguageModelDownloadProgressEvent) => void
	): void;
}

interface LanguageModelCreateOptions {
	signal?: AbortSignal;
	monitor?: (monitor: LanguageModelMonitor) => void;
	initialPrompts?: LanguageModelMessage[];
	temperature?: number;
	topK?: number;
	expectedInputs?: LanguageModelExpected[];
	expectedOutputs?: LanguageModelExpected[];
}

interface LanguageModelPromptOptions {
	signal?: AbortSignal;
	responseConstraint?: object;
}

interface LanguageModelSession {
	prompt(
		input: string | LanguageModelMessage[],
		options?: LanguageModelPromptOptions
	): Promise<string>;
	promptStreaming(
		input: string | LanguageModelMessage[],
		options?: LanguageModelPromptOptions
	): ReadableStream<string> & AsyncIterable<string>;
	destroy(): void;
}

interface LanguageModelFactory {
	availability(options?: LanguageModelCreateOptions): Promise<LanguageModelAvailability>;
	create(options?: LanguageModelCreateOptions): Promise<LanguageModelSession>;
}

declare global {
	const LanguageModel: LanguageModelFactory | undefined;
}

export type {
	LanguageModelAvailability,
	LanguageModelSession,
	LanguageModelCreateOptions,
	LanguageModelPromptOptions,
	LanguageModelMonitor,
	LanguageModelDownloadProgressEvent,
	LanguageModelFactory
};

export {};
