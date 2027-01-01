# Hwpcolab-agent Kordoc Engine Assets

This directory replaces the previous `resources/claw-hwp/` sidecar tree with a
**Kordoc**-based Node engine adapter. The in-app `rhwp` WASM viewer
(`public/vendor/rhwp/*`, `src/core/rhwpEngine.ts`) is unchanged and stays the
document renderer; Kordoc is the parse / inspect / edit / generate engine.

## Layout

| Path | Purpose |
| --- | --- |
| `vendor/kordoc/` | Vendored `kordoc@4.26.40` CommonJS bundle (`dist/index.cjs` + `hayro-pdf.wasm`), templates, LICENSE (MIT), NOTICE |
| `vendor/deps/` | Minimal runtime dependencies of Kordoc's CJS bundle (`cfb`, `jszip`, `markdown-it`, `zod`, `fflate`, and transitive packages) |
| `scripts/kordoc_extract.cjs` | Extraction CLI: `--format markdown\|text`, `--inspect --with-cell-text`, `--json` (reference-extractor), `--dump-cells` |
| `scripts/kordoc_edit.cjs` | Stdin-JSON operation bridge used by the `execute_claw_ops` Tauri command, the Vite dev bridge, `hwp-cli` and tests |
| `scripts/lib/kordoc.cjs` | Loader + Kordoc IR helpers (pre-order table flattening, inspection payloads) |
| `scripts/hwpx_xml_ops.mjs` | Retained OWPML (HWPX) granular-op compatibility module (former `hwpx-edit.js`) for table/layout operations Kordoc's patch API does not cover; includes the engine-level Policy Guard (G2/G4/bounds) |
| `scripts/hwp_xml_ops.mjs` | Retained HWP 5.x compatibility module (former `create.js`, rhwp WASM editor) for legacy `.hwp` ops and blank-document setup |
| `scripts/cell-patch.js` | Retained in-place HWP binary cell patcher imported by `hwp_xml_ops.mjs` (raw-patch path) |
| `scripts/cell-inspect.js`, `scripts/security-guard.mjs` | Table enumeration + shared ZIP-bomb / policy-guard module used by the compatibility modules and both skill CLIs |
| `scripts/vendor/{rhwp,fflate,cfb}/` | Vendored deps used by the compatibility modules and skills |
| `scripts/references/chart-templates/` | Chart templates referenced by `cell-patch.js` |
| `scripts/templates/hancom_native_stub.hwpx` | Template used by the HWPX compatibility module for list/numbering infrastructure |
| `scripts/{unpack,pack,validate,make_seal}.py` | Python helpers behind `hwp-cli unpack\|pack\|validate` and seal placement |
| `themes/` | Theme markdown files referenced by `hwp_xml_ops.mjs` (not used by the UI directly) |
| `templates/blank.hwp` | Blank A4 HWP 5.x template used when creating a new `.hwp` document |

## What runs on Kordoc vs. compatibility modules

- **Kordoc primary path**
  - Markdown extraction and document/table inspection for every format Kordoc
    supports (HWP 5.x, HWPX, DOCX, PPTX, XLSX, PDF, …), used for AI context,
    `inspect_document`, `extract_markdown`, and attachments.
  - Blank `.hwpx` creation (`markdownToHwpx("")`).
  - Common text edits: `set_cell_text`, `replace_text`, `set_paragraph_text`,
    `append_paragraph`, `append_heading`, row insert/delete, and `place_seal`
    (HWPX) via `parse → IR edit → blocksToMarkdown → patchHwpx / patchHwp`.
- **Compatibility fallback**
  - Kordoc's patch API skips style-only or granular structural edits; in that
    case (or for operations outside its vocabulary such as cell borders,
    backgrounds, merges, widths, images, and nested tables) the adapter delegates
    that single operation to the retained compatibility module. Mixed batches
    are applied sequentially against the current bytes in a temporary file and
    written atomically at the end.
  - `.hwp` documents keep full legacy operation coverage through
    `hwp_xml_ops.mjs` + `cell-patch.js`; native Kordoc `patchHwp` handles
    text/paragraph/cell edits on the primary path.

## Policy Guard

`kordoc_edit.cjs` validates the whole batch before touching the document
(G4: `setup_document` on an existing document, G2: excluded cells from
`policyContext.excludedRegions`, nested-table size limits, negative
coordinates). Delegated operations also receive the same `policyContext`, and
`hwpx_xml_ops.mjs` re-runs its own engine-level `validateHwpxOperations()`.
A violation fails the batch with `Policy Guard 위반` and leaves the file
byte-identical.

## Zero-config runtime

The Kordoc runtime is vendored so no `npm install` is needed at app runtime
(same zero-config principle as the previous vendored sidecar). The adapter only
needs Node.js 20 or newer on `PATH` (or bundled next to the executable under
`resources/kordoc/node(.exe)`), which the Rust bridge already resolves.

Licenses: Kordoc is MIT (`vendor/kordoc/LICENSE`, `NOTICE`); bundled
dependencies keep their own LICENSE files.
