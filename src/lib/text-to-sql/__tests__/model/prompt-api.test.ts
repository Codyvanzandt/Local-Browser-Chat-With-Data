import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
	checkAvailability,
	isPromptApiSupported,
	prepareLocalModel,
	promptJson,
	promptText,
	destroyLocalModel
} from '../../model/prompt-api';
import type { LanguageModelFactory } from '../../model/language-model';

const availability = vi.hoisted(() => vi.fn());
const create = vi.hoisted(() => vi.fn());
const prompt = vi.hoisted(() => vi.fn());
const destroy = vi.hoisted(() => vi.fn());

	const languageModel = globalThis as typeof globalThis & {
		LanguageModel?: LanguageModelFactory;
	};

	beforeEach(() => {
		destroyLocalModel();
		availability.mockReset();
		create.mockReset();
		prompt.mockReset();
		destroy.mockReset();

		languageModel.LanguageModel = {
			availability,
			create
		};

	create.mockResolvedValue({ prompt, destroy });
	prompt.mockResolvedValue('SELECT 1');
});

describe('prompt-api', () => {
	it('detects when the Prompt API is missing', () => {
		languageModel.LanguageModel = undefined;
		expect(isPromptApiSupported()).toBe(false);
	});

	it('checks availability through LanguageModel', async () => {
		availability.mockResolvedValue('available');
		await expect(checkAvailability()).resolves.toBe('available');
		expect(availability).toHaveBeenCalled();
	});

	it('creates a session and sends text prompts', async () => {
		availability.mockResolvedValue('available');
		prompt.mockResolvedValue('  answer  ');

		await expect(promptText('hello')).resolves.toBe('answer');
		expect(create).toHaveBeenCalledTimes(1);
		expect(prompt).toHaveBeenCalledWith('hello');
	});

	it('requests structured JSON responses', async () => {
		availability.mockResolvedValue('available');
		prompt.mockResolvedValue('{"metrics":[],"mentions":[]}');
		const schema = { type: 'object' };

		await expect(promptJson('extract', schema)).resolves.toEqual({ metrics: [], mentions: [] });
		expect(prompt).toHaveBeenCalledWith('extract', { responseConstraint: schema });
	});

	it('reuses the same session across prompts', async () => {
		availability.mockResolvedValue('available');
		await promptText('one');
		await promptText('two');
		expect(create).toHaveBeenCalledTimes(1);
	});

	it('throws when availability is unavailable', async () => {
		availability.mockResolvedValue('unavailable');
		await expect(prepareLocalModel()).rejects.toThrow(/not available/i);
	});
});
