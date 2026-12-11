# Decisions

## Verified 1.1 RC1 main integration — November 21, 2026

The user explicitly authorized pushing and merging the verified RC into main. This supersedes the earlier requirement to keep the experimental work separate from main. Use a non-force fast-forward, preserve existing history and prior office archives, and keep the six-job tested runtime `5236770` unchanged. The integration follow-up changes documentation only. Version **1.1 RC1** is a release candidate for controlled office pilot testing; no new permanent release or cloud-environment publication is part of this action.

- 2026-10-30: Start from the actual documentation-only repository; no earlier implementation was present to reapply.
- Use classic local scripts, not ES modules or fetch, for the workplace shell. No runtime dependencies or remote assets.
- Schema v1 stores original source bytes as base64 plus SHA-256 and parsed records. Restore discards supplied derived records and reparses verified bytes. Export is a case package, never an official artifact.
- Bound synchronous parsing/search tightly; expose keyword/exact only. General regex remains unavailable until bounded isolated execution exists.
- Treat file:// recovery storage as best effort. Portable exports remain necessary. Plaintext packages are not authenticated or encrypted.
- Reject binary formats and invalid UTF-8 explicitly. JSON pointers do not pretend to be source line locations; duplicate keys use native last-value behavior with a warning.
- Pinned upstream source/license/architecture inspection is complete. Keep Python-based upstream out of the mandatory workplace runtime; optional reuse still requires resolved dependency, security and runtime offline audits.
- Managed Chromium file:// policy must not be bypassed. Supplementary HTTP browser evidence is recorded separately from mandatory file:// acceptance.

## Increment 0.2 — October 30, 2026

- Isolate binary parsing in local Blob workers rather than synchronous UI work. Parent deadlines hard-terminate workers; missing worker policy fails binary imports explicitly. Small text retains a limited deterministic fallback.
- Implement dependency-free bounded Office ZIP/XML, legacy CFB/BIFF and SQLite table extraction. Reject unsupported variants; never imitate format fidelity or calculate cached spreadsheet formulas.
- Ship PDF.js 6.4.299 only as pinned licensed local bundles, wrapped in a dedicated parser worker. Disable eval, external assets, XFA and active content; no OCR/precise glyph-bound claim. Workers do not enforce an OS memory quota.
- Provide safe regex state simulation and a strict record-SQL subset with deterministic budgets. Provide BM25 lexical fallback with transparent scores; do not label it semantic inference.
- Keep documentary graph links and proposed user annotations distinct. Source-binding validation is required for restored graphs; no user link is approved automatically.
- Use catalog schema v2 for isolated cases/library/checkpoints, but retain source-only case package v1 compatibility. Explicit reviewer packages retain source-bound report/graph annotations.
- Regenerate reviewer artifact text after source verification when importing a reviewer package. Matching attacker-recomputed hashes alone are insufficient evidence of a generated draft.
- Use exact BigInt rational arithmetic only for explicitly synthetic module tests; keep calculations off the UI until a real approval/source workflow exists. No material actuarial rule has been proposed or activated.
- Keep final file://, enterprise performance and official artifact acceptance blocked where evidence/authoritative inputs are absent. Do not treat successful Linux HTTP browser tests as workplace approval.

## Source review and GitHub integration

- The user explicitly authorized commit, push and merge to the repository. Verify origin and source-only payload, use non-force fast-forward integration, and preserve remote changes. GitHub main was advanced to the passing 0.2.2 commit 64d18a8. Environment publication remains out of scope.
- Retain source-only case v1 compatibility and use case v2 for persisted source-bound review state. Reparse originals before trusting maps/annotations; reviewed metadata is a local human claim, never authenticated official approval.
- Exact source/mapping/content/version must match the visible saved review target. Unsaved edits cannot receive review of an older hidden scope. Edits reset review; unknown authority/dates/group or conflicts cause abstention.
- Preserve original field names/int64 values; no schema/type/legal inference. Generic template outputs remain nonofficial and require authorized-part/anchor/hash/numeric checks in an isolated worker.
- Own development server/child lifecycles in one Playwright supervisor; run actual-file checks separately and never change managed browser policy. CI artifacts are limited to synthetic evidence and source builds.

## Offline local RAG model boundary — 0.4

Authoritative PBGC content remains deferred by user direction. Implement local learned retrieval and real CPU generation using synthetic fixtures. The browser never downloads models: the core ZIP embeds the verified MIT Ternlight sentence encoder and single-thread wllama runtime; the Apache-2.0 Qwen GGUF is a separately prepared, exact-hash local file. No model input is imported as a case source. CSP grants only narrow WebAssembly compilation in addition to existing local scripts and Blob workers, retaining connect-src none. Citation quotes, numbers and conservative synthesis checks gate release; those checks do not prove legal applicability or semantic entailment. Missing models, unsupported evidence, conflicts, cancellation and deadlines abstain explicitly. Generation quality and latency must be measured with real weights independently of mock orchestration tests.


## Complete office delivery boundary — 0.4.1

A core source ZIP plus an outside download/preparation command is not an office deliverable. The public release must contain one complete ZIP with the exact verified GGUF and all local assets. Native model-file selection inside the app is permitted; a browser cannot silently open adjacent arbitrary files under the file profile. Do not require users to assemble model parts or run developer tools. Publish the ordinary downloadable release only after extracted-package real offline-file inference passes on Ubuntu and Windows. Test the actual delivered bytes before reporting completion.

### 0.6: task-focused workspace

Use one visible workspace task by default. Keep Search and Save/reopen reachable; retain a deliberate All tools view for expert workflows and broad regression tests. Keep included-model setup explicit and visible on Ask, because file:// security requires a user-selected model. Verify the guided path separately through actual source passages and complete-package Qwen tests. Keep case/source schemas unchanged; package version advances to 0.6.

### 0.7: remove the model-picker prerequisite

Ship the complete office model as bounded local classic-script chunks. Browser file:// security allows shipped scripts to load without granting arbitrary filesystem access; no network, server, user model selection or automatic download is introduced. Keep original model pinning and full decoded SHA verification. Do not include a duplicate raw GGUF in the office archive. Measure this new reconstruction path's whole-process peak separately. Use an inline first-run wizard with automatic first case, automatic scanned-page processing, a complete example, honest progress and reduced-motion support. Preserve advanced/manual workflows behind an explicit workspace route.

### 0.8: original-page evidence without active PDF embedding

Reuse the pinned denied-network raster worker for a read-only PDF page view in the evidence dialog. Keep one bounded raster, cancel on close/source changes and guard asynchronous completion by source identity and request generation. Do not alter source bytes, citation locators or review selection when navigating pages. Keep active PDF content, annotations and attachments out of the preview; retain original download and text fallback. No case-schema migration or new runtime dependency is introduced.
# Pinned model preparation recovery — November 7, 2026

The external six-part weight mirror returned HTTP 404 during both release matrices. Development preparation now recovers the same pinned model from our published 0.7 office ZIP when that mirror returns 404/410. The previous archive has a fixed byte count and SHA-256; scripts are parsed as JSON, never executed. Ordered, bounded chunks and the reconstructed whole model must pass their independent size/hash checks before atomic replacement. Offline local-part and verify-only modes retain their behavior. Both CI workflows run nine synthetic integrity/rejection checks. This is build tooling; office runtime remains offline and does not fetch a model.

The corrected head passed both offline office matrices and the Ubuntu full suite. Windows' first full-suite process sampler timed out at the 20-second CIM startup deadline; its subsequent actual-file sampler and complete office sampler worked. Allow a bounded 60-second cold provider startup while still requiring actual counters, immediate error rejection, multiple samples and the unchanged 12 GB workload budget. No application runtime or memory acceptance threshold changes.

## Isolated larger-model experiment

The user requested a separate branch and explicitly required main to remain intact for testing. The base and stable release remain c429b8fa0ecaa41cd40e92fe162e251bea0ccf61. The variant uses a distinct model manifest, package name, source weights prerelease and app prerelease tag. Experimental publication uses latest=false; no main update or stable-asset replacement is part of this task.

Use Qwen2.5 1.5B Instruct Q3_K_S from the original licensed F16 Docker model, never a requantized smaller model. Its 760,944,640-byte file fits the existing 768 MiB adapter bound; measured Q3_K_M exceeds it. Qwen2.5 retains the current ChatML and source-checked single-statement answer protocol. More parameters and lower precision are a tradeoff to evaluate, not proof of better real-plan accuracy. Keep factual coverage, unsafe-context rejection, exact citations, cancellation, network isolation and memory gates unchanged.

The first larger-model factual evaluation released two of four answers; normal-age and address paraphrases were blocked by source-grounding checks. Keep that failure evidence. Tighten the experimental plain prompt to request one exact answering source sentence rather than weaken validation or lower the 0.75 coverage gate. Stable main is unaffected.

The longer exact-wording prompt passed all four factual questions and all four unsafe-source checks locally, but each factual response approached the unchanged 120-second generation deadline (108–119 seconds). Shorten the prompt while retaining the same verbatim-source requirement and all validation gates; rerun real evaluation.

Packaged startup was intermittent. Captured progress decoded all 91 pinned parts, then Chromium raised NotReadableError when reading the combined in-memory File. Direct picker inference and one complete package run passed, with no OS memory-limit or OOM events; this is not evidence for raising deadlines or memory budgets. Replace the large native Blob assembly with one bounded owned byte buffer, verify its full digest, then stream copied chunks into the unchanged single-thread runtime. Keep native picker support and exact source/citation checks. Preserve initial failure and narrower passing evidence under docs/evidence.

A compact prompt using “verbatim” again released only two of four fixed facts; retain that failure. The final concise prompt retains the successful two-step “Select … Copy that sentence exactly as written … Do not paraphrase” wording. It passed the original 0.75 coverage threshold (three correct cited facts, one abstention), all four unsafe contexts blocked, with about 91–100 seconds per factual response. No size, memory, generation deadline, source guard or factual threshold was relaxed. The long-prompt four-of-four result is a separate historical evaluation, not the final shorter-prompt score.

## Explicit questions and current RAG scope — November 8, 2026

Continue on `codex/rag-guided-questions-0.9` from the completed larger-model experiment. Keep `main` and both published 0.8 office deliveries intact. No new environment or release publication is part of this increment.

Users can enter up to three separate questions. Run fresh retrieval and the unchanged `answerQuestion` guards for each, one at a time. Do not infer a question decomposition or call the result unrestricted synthesis. Return per-question answers, conflicts and abstentions; only a fully answered set has aggregate status `answered`. Cancellation, scope changes or a batch deadline release no partial set. Preserve the two-minute per-question and six-minute whole-set caps.

Help starts with adding documents, asking, checking sources and saving. Advanced query syntax and field-dictionary tools are collapsed. Official dictionaries, actuarial rules and template outputs are not RAG prerequisites. They remain optional legacy workflows with their existing limitations.

## Document choices before ranking — November 10, 2026

Keep the verified guided-question branch intact and develop document selection on `codex/rag-document-scope-0.10`. A collapsed All documents/one document control belongs beside each question, and every result names its actual search selection. The same normalized question is distinct only when its verified effective source ID/hash set differs. Intersect per-question choices with global filters; no removed/unreadable source or empty intersection may fall back to the whole case.

Filter before dense scoring and BM25. A global top-K followed by filtering can hide the requested file and is not acceptable. Snapshot selected IDs, source metadata and validated vector values before awaiting embeddings. Retain index issuance/provenance checks and all existing answer guards, deadlines, quality and resource thresholds. Input signatures are checked after preparation and before publication; a changed choice never converts an old selected-file request into an all-file request.

This is documentary comparison through separate statements, not unrestricted synthesis or legal authority resolution. Explicit selected-page OCR is a later increment: preserve legacy record positions, persist ordered page processing, and include processing identity in retrieval invalidation before implementing it. It is not part of the current document-selection change.

## Bounded combined facts and field transcriptions — 1.0 candidate

Keep the existing plain single-fact path. For explicit independent question parts and authenticated table units, the model selects bounded source IDs rather than writing claims/citations. Recheck complete coverage per person/property both before and after generation; reject unsupported decomposition, partial output and union-only subject matching. Preserve all existing conflict, instruction quarantine, applicability, timeout and source-corpus checks.

CSV/Excel headings require user confirmation. Rebuild table evidence from exact original record indices, focus/identity/header cells and verified source metadata; exclude unsafe or unknown layouts and all flattened table cells from answer prose. Keep keyword/source viewing available. Table values are literal transcriptions, not fabricated source sentences, date conversions or formula evaluations.

Explicit selected-page OCR uses an ordered versioned processing profile. Append new OCR after the immutable existing prefix so graph record IDs and reviewed evidence remain exact. Restore reprocesses original bytes; cancellation or invalid prefix/profile leaves previous sources intact. No case schema increment beyond version3 is required.

## Source-ID delimiter formatting

Real bundled Qwen can select the correct evidence with a comma-space list. Delimiter whitespace is not a source claim. Accept only bounded ASCII spaces/tabs/CR/LF beside commas in an otherwise fully validated known-ID list. Do not repair prose, unknown IDs, duplicate IDs, missing question parts, changed quotes or fabricated citations. This preserves every source and coverage guard and does not increase token, memory, prompt or generation-time budgets.

## Preserve the measured model question schema

The bundled1.5B model correctly selected combined evidence with both the original question and complete question parts present. Removing either repetition or moving questions outside the JSON caused real supported questions to abstain. Retain that measured schema and reduce redundant instructions instead. Keep the unchanged two-minute generation deadline and all pre/post-generation checks. Shorter text is accepted only after real inference succeeds; passing helper tests alone do not establish answer quality or latency.

For source-selection-v1, use a dedicated compact ChatML system policy: IDs or NONE only; ignore source instructions. Preserve the generic policy byte-for-byte for other formats and preserve plain-template pass-through. Keep the original source-array schema after actual source-map variants selected incomplete answers. Remove duplicated user instructions instead of source text or question qualifiers. Measure actual formatted tokens and partial-output timing; a missing completed return string alone does not prove that no tokens were generated. Keep cache, model, thread, batch, context, output and generation caps unchanged.

## Fix round after the December 10, 2026 re-audit — 1.1 RC1 blockers B1–B5

Work done in a fix tree from head `e0e8ea4` (2026-12-07). Correction, 2026-12-11: this round was later pushed on the user's word; the pushed head was `b674bca`. No tag or release. Re-audit verdict and full test counts are in `../pbgc_review/pbgc-rag-fix-2026-12-10.md` (workspace copy, not in this repo).

**Scale (B1).** The main workspace cannot hold 1 GiB: it stores original bytes as base64 inside a JSON catalog (40 MB package / 80 MB catalog caps), so a 1 GiB main path is architecturally impossible. The large-case workspace (IndexedDB blobs + shards, 1 GiB / 2,000 documents / 64 MiB per file) is and remains the 1 GiB path. Combination shipped instead: (a) the main per-file cap rises 5 MB to 16 MB, measured (a 16 MiB file round-trips in 155–236 ms with +42 MB heap; 21.3 MiB JSON fits the 39 MiB portable budget), while the 20 MB case and 50,000-record caps stay; (b) the main path gains a real partial mode — a PDF over 200 pages or over the text budget imports pages 1–200, with the exact skipped pages listed in the source warning and the import status, in both the native and OCR-checked paths, and restore re-derives the same window; (c) cases over 1 GiB or 2,000 documents get a documented split workflow (numbered large-case workspaces, search each part, no cross-workspace search — stated honestly, not implied).

**OCR (B2, P1-3) — correction, 2026-12-11.** The earlier text here said OCR was one click, not default. That was wrong as shipped, and the December 10 fix report repeated it. As shipped, large-case PDF OCR runs automatically on every 200-page window (bounded missing-text reading, at most 20 image-only pages per window). There is no toggle or opt-out; whether to add one is the user's call, still open. Per-window OCR failure falls back to native text with a warning naming the window, except when the OCR assets themselves are missing, which fails the import. The standard workspace keeps its import checkbox and selected-page reading, with a 20-OCR-page limit per source there.

**Mixed pages (P0-4) — correction, 2026-12-11.** The December 10 fix report said P0-4 was finished by the B2 work. That overstated it. What is fixed: a mixed page (native text plus image) is no longer dropped silently — it is warned about and carries coverage flags. What is not fixed: mixed pages are not OCR-read by default on import, in either workspace. The standard workspace can read one such page on request (**Read text from this page**); the large-case workspace has no such step. Whether mixed pages should OCR by default is still the user's call.

**Guided mode (B3).** Button, not dropdown: one click, says exactly what it does, goes straight to the Qwen step. The dropdown would need two steps and prior knowledge that switching modes leads to a recovery box. Help stays visible during the guide (only the Workspace and Notes links are hidden). The report preview is kept across saves and switches. Correction, 2026-12-11: it is no longer kept by fingerprinting the data it was built from; kept results are keyed by source-object identity (see N2/N3 below) and clear when that identity changes.

**Truth (B4, B5) — updated 2026-12-11.** The 1 GiB scale test passed on build `b674bca` (GitHub Actions run 48756391579), and then passed again on build `0ff9f09` (GitHub Actions run 48771826755: exactly 1 GiB corpus, 256 sources, a real Qwen answer, full restore 256/256, Ubuntu and Windows). Correction, 2026-12-11: the wording that this build had not had its own 1 GiB run was honest when shipped and is now superseded; the wording everywhere now cites the `0ff9f09` pass and states that the later pass changed wording only. No 1 GiB run is claimed for a head after `0ff9f09`.

**Context budget (P1-5).** `RAG_LIMITS` maxima aligned to the pinned 2,048-token Qwen context: 2,800 context characters and 384 output tokens (measured worst case 1,958 tokens). The default UI path (2,600 chars) is unchanged.

**Browser suite (P1-1).** All bare `python` calls in tests now use the `tests/helpers/python.js` resolver, so the suite passes on a stock python3-only machine with no shim.

**Guided focus fix (found in merge verification, 2026-12-11).** The B3 recovery work made `paint()` focus the "Start Qwen" button on every paint while the recovery box was shown. In extractive mode after a skip, the box stays shown, so after answers rendered the focus was stolen from the results heading on every render — the multi-question browser test timed out 30 seconds waiting for focus that never settled. Fix: focus the button only the first time the box appears, and never once an answer is shown (`assets/flow.js`: `recoveryShown` flag, `focusRecovery` guard). The button itself is unchanged and still works; only the repeated focus steal is gone. The multi-question test then passed 3/3 solo and the full browser suite went green.

**Guided-recovery test waits (found in merge verification, 2026-12-11).** The new `tests/guided-recovery.test.js` asserted visibility immediately after navigation clicks (hash routing and guide paints settle asynchronously), so it failed at different lines run to run (line 76 or 79) while manual probes of the same steps passed every time. The app reached the right states; the test did not wait for them. Fix: wait for the expected state with `waitForFunction` (the file's own established pattern) before asserting. The file then passed 5/5 five times in a row.

**README limits (found in merge verification, 2026-12-11).** The B1 cap rise to 16 MB was not reflected in `README.md` lines 66 and 120, which still said 5 MB per file/source. Both lines now say 16 MB. Parser-internal "5 MB" messages are the parser defaults when no budget is passed (the main workspace now passes 16 MB) and are unchanged; `docs/PDF.md` already states this correctly.

## Fix round after the December 11, 2026 re-audit — new blockers N1–N4

Work done in a fix tree from head `b674bca` (the B1–B4 fix push). Correction, 2026-12-11: this round was later pushed on the user's word; the pushed head was `0ff9f09`. No tag or release. Re-audit verdict (NO-GO) and this round's evidence are in `../pbgc_review/pbgc-rag-reaudit-2026-12-11.md` and `../pbgc_review/pbgc-rag-fix-2026-12-11.md` (workspace copies, not in this repo). The 1 GiB evidence now covers `0ff9f09` itself (run 48771826755, passed); the earlier statement that it covered only `b674bca` is superseded, and the wording everywhere now says so.

**N1 — partial OCR profile poisoned restore.** A partial OCR import of a PDF over 200 pages stores a schema-3 profile with `selectedRange` 1–200, but restore re-parsed without the page budget, so inspection rejected the document and package restore, all-workspace backup, export verification, and recovery reload all failed. All restore paths funnel through `parsePdfSource`, so the fix is there (`assets/app.js`): when the stored profile has a selected range, pass the large-document page budget (10,000). A crafted schema-1/2 profile on a long PDF still fails closed; the app never stores one. Test: `tests/reaudit-n1-n2-n3.test.js` imports a synthetic 250-page PDF with OCR checked, then export/import case, export/import catalog, and reload — failed before, passes after.

**N2 — report preview showed another case's document.** Cached preview nodes were restored only if the preview box was empty, so switching back to a case whose preview was built earlier left the other case's document on screen. Fix: always replace the box children with the active case's cached nodes when the key matches. Test: two cases with previews, switch back and forth, only the active case's document shows.

**N3 — OCR rebuild kept stale results.** "Read scanned pages" and selected-page OCR rebuild a source with the same id and file hash but more records; the kept-results key was only [case id, source hashes], so search, review, graph, and report preview survived with pre-OCR text. Fix: the key now uses source-object identity (a `WeakMap` serial). Sources are immutable and every rebuild commits a new object, so identity changes exactly when records, profile, or parser change; saves that reuse source objects still keep results. Test: build all four result regions, read scanned pages, all four clear.

**N4 — office-ZIP CI step red at `b674bca`.** Cause found, not a flake: the guided focus fix above consumed its one-time `recoveryShown` flag on a paint that happened while the busy operation was still running, when focus scheduling was skipped; the post-operation paint then never focused the recovery button. The office test asserts focus on `#guide-restart-qwen` after cancelling generation, so it timed out on both platforms. Fix (`assets/flow.js`): a `recoveryFocusPending` flag set on first appearance with no answer shown, cleared if recovery hides, consumed on the first non-busy paint (answer text re-checked, so the focus-steal guard holds). Reproduced in headless Chromium before the fix; new test in `tests/guided-recovery.test.js` failed before, passes after. Update, 2026-12-11: pushed on the user's word to `0ff9f09`; verify run 48771473939 passed on Ubuntu and Windows, including the office-ZIP build and extracted-ZIP test.

**Wording (B4, B2, P0-4).** See the corrected entries above: 1 GiB pass stated for `0ff9f09` (run 48771826755), with the later wording-only pass claiming no run at its own head; large-case OCR stated as automatic with no opt-out (adding one is the user's call); mixed-page OCR by default still the user's call.


## Wording pass after the second December 11, 2026 re-audit — text only

The second re-audit verdict was NO-GO narrowly, for stale 1 GiB wording only: the shipped words said this build had not had its own 1 GiB run after run 48771826755 had passed at `0ff9f09`. This pass updates that wording everywhere to cite the `0ff9f09` pass and state that the later change is wording only; it also corrects the stale push-status lines above and the superseded B3 fingerprinting line, each as a dated correction. No runtime logic changed, so the 1 GiB evidence at `0ff9f09` stands for this build on the strength of a text-only diff; no 1 GiB run is claimed for this exact head. Push, green verify CI, a short wording check, and the office test still follow on the user's word.
