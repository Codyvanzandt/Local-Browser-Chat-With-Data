# Local Text-to-SQL

Browser-local semantic text-to-SQL MVP. Asks natural-language questions over mock faculty data using:

1. Local LLM extraction (Chrome Prompt API / Gemini Nano, with a deterministic stub fallback)
2. Fuse.js mention resolution against a YAML semantic layer
3. DuckDB-Wasm SQL generation, validation, and execution

## Run

```bash
npm install
npm run dev
```

Open the app, try an example question, and clarify when prompted (e.g. two faculty named Michael Wong).

## Test

```bash
npm test
```

## Notes

- All query results stay in the browser.
- If the Prompt API is unavailable, the UI shows **Using stub model** and a heuristic stub drives extraction/SQL/summary so the pipeline still demos end-to-end.
- Semantic config lives in `static/semantic-layer.yaml`.
- Core logic lives in `src/lib/text-to-sql/` (semantic, resolution, sql, model, pipeline, db).
