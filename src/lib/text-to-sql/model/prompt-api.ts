import type {
	LanguageModelAvailability,
	LanguageModelDownloadProgressEvent,
	LanguageModelMonitor,
	LanguageModelSession
} from './language-model';
import { PromptApiError, PromptApiUnavailableError } from './model-error';

const ENGLISH_TEXT_SESSION = {
	expectedInputs: [{ type: 'text' as const, languages: ['en'] }],
	expectedOutputs: [{ type: 'text' as const, languages: ['en'] }]
};

export type ModelStatus =
	| { state: 'checking' }
	| { state: 'unsupported' }
	| { state: 'unavailable'; reason: string }
	| { state: 'downloadable' }
	| { state: 'downloading'; progress: number }
	| { state: 'ready' };

let cachedSession: LanguageModelSession | null = null;

export function isPromptApiSupported() {
	return typeof LanguageModel !== 'undefined';
}

export async function checkAvailability(): Promise<LanguageModelAvailability> {
	if (!isPromptApiSupported()) return 'unavailable';
	return LanguageModel!.availability(ENGLISH_TEXT_SESSION);
}

export async function probeModelStatus(): Promise<ModelStatus> {
	if (!isPromptApiSupported()) {
		return {
			state: 'unavailable',
			reason: 'This browser does not expose the Chrome Prompt API (LanguageModel). Use Chrome 148+ on desktop.'
		};
	}

	const availability = await checkAvailability();
	if (availability === 'available') return { state: 'ready' };
	if (availability === 'downloadable' || availability === 'downloading') return { state: 'downloadable' };

	return {
		state: 'unavailable',
		reason:
			'Gemini Nano is unavailable on this device. Chrome requires desktop, 16 GB RAM, 4+ CPU cores, and ~22 GB free disk.'
	};
}

export async function prepareLocalModel(onDownloadProgress?: (progress: number) => void) {
	if (cachedSession) return cachedSession;

	const availability = await checkAvailability();
	if (availability === 'unavailable') {
		throw new PromptApiUnavailableError(
			'Gemini Nano is not available. Use Chrome 148+ on a supported desktop device with enough RAM and disk space.'
		);
	}

	cachedSession = await LanguageModel!.create({
		...ENGLISH_TEXT_SESSION,
		monitor(monitor: LanguageModelMonitor) {
			monitor.addEventListener('downloadprogress', (event: LanguageModelDownloadProgressEvent) => {
				onDownloadProgress?.(event.loaded);
			});
		}
	});

	return cachedSession;
}

export async function promptText(prompt: string) {
	const session = await prepareLocalModel();
	try {
		return (await session.prompt(prompt)).trim();
	} catch (error) {
		throw toPromptApiError(error);
	}
}

export async function promptJson<T>(prompt: string, responseSchema: object) {
	const session = await prepareLocalModel();
	try {
		const text = await session.prompt(prompt, { responseConstraint: responseSchema });
		return JSON.parse(text) as T;
	} catch (error) {
		throw toPromptApiError(error);
	}
}

export function destroyLocalModel() {
	cachedSession?.destroy();
	cachedSession = null;
}

function toPromptApiError(error: unknown) {
	if (error instanceof PromptApiUnavailableError || error instanceof PromptApiError) return error;
	const message = error instanceof Error ? error.message : String(error);
	return new PromptApiError(message);
}
