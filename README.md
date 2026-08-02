Browser-local semantic text-to-SQL MVP using the Chrome Prompt API (Gemini Nano), Fuse.js resolution, DuckDB-Wasm, and a YAML semantic layer.

## Run

```bash
npm install
npm run dev
```

Open the app in **Chrome 148+ on desktop**. Gemini Nano downloads on first use through the Prompt API.

## Gemini Nano requirements

The Chrome [Prompt API](https://developer.chrome.com/docs/ai/prompt-api) runs Gemini Nano locally. Your environment needs:

- Chrome 148+ on Windows 10+, macOS 13+, Linux, or Chromebook Plus
- 16 GB RAM and 4+ CPU cores (CPU inference) or 4 GB+ VRAM (GPU inference)
- ~22 GB free disk in the Chrome profile volume
- Unmetered network for the first model download

In Chrome, confirm the model at `chrome://on-device-internals`. If `LanguageModel.availability()` returns `downloadable`, use the in-app **Download Gemini Nano** button (requires a user click).

This cloud dev VM exposes `LanguageModel` but reports `unavailable` because it has 15 GB RAM. Run locally on a supported machine to use the real model.

## Test

```bash
npm test
```

## Notes

- All query results stay in the browser.
- There is no heuristic stub fallback; extraction, SQL, and summarization all call Gemini Nano.
- Semantic config lives in `static/semantic-layer.yaml`.
- Core logic lives in `src/lib/text-to-sql/`.
