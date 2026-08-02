export class PromptApiUnavailableError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'PromptApiUnavailableError';
	}
}

export class PromptApiError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'PromptApiError';
	}
}
