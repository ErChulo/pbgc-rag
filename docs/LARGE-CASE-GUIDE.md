# Use a large case

This guide covers **1.1 RC2** (tag `v1.1.0-rc.2` at `a347539`), a candidate for controlled office testing. Office CI is green at that tagged head ([run 48786878928](https://github.com/ErChulo/pbgc-rag/actions/runs/48786878928)). The 1 GiB scale test passed on build `0ff9f09` ([run 48771826755](https://github.com/ErChulo/pbgc-rag/actions/runs/48771826755): exactly 1 GiB, 256 sources, a real Qwen answer, full restore 256/256, Ubuntu and Windows). `a347539` is wording-only after that run; no 1 GiB run is claimed for the exact tagged head. Still open: the office test on a real desktop, and search across split case parts (see the last section). Keep the earlier app in its own folder. The earlier six-job pass at `5236770` is [1.1 RC1 evidence only](evidence/audit-5236-public-ci-status.json).

## When to use this workspace

Use the main workspace for a small case: files up to 16 MB each, 20 MB and 50,000 excerpts per case. A PDF over 200 pages there imports its first 200 pages only, with the skipped pages listed under the document. Use this large case workspace for anything bigger: up to 1 GiB of originals, 2,000 documents and 64 MiB per file. A case over 1 GiB or 2,000 documents must be split — see the last section below.

## Open the case workspace

1. Extract the complete office app. Keep `index.html`, `assets`, `vendor` and `models` together.
2. Double-click `index.html`. Choose **Get started**. You can choose **Use source passages instead** to start without Qwen.
3. Open **Case**. Choose **Open a large case workspace**.
4. Enter a case name. Choose **Create large case**.
5. Use **Add case documents** to select the original files. Wait for import to finish. Read all listed errors and coverage notes.

The app stores each original file separately. Completed imports remain when you cancel a later file. A cancelled, incomplete new file is removed. You can add the remaining files later; identical originals are kept once.

The configured bounds are 1 GiB of originals, 2,000 documents and 64 MiB per file. A parser or browser storage limit can be lower. These bounds do not certify performance. PDFs are read in 200-page groups. Scanned pages with no text are read automatically in every group, up to 20 pages per group. There is no toggle or opt-out, so a scanned case can take longer to import. A page with some text and an image is not read automatically; the import notes warn about it and flag its coverage. Pages that still have no text are listed. Check machine-read words and numbers against the original page.

## Find and check information

1. Under **Documents for this question**, choose one document or **All documents**.
2. Enter a short question. Include a plan name, participant ID or date when needed.
3. Keep **Find source passages** selected. Choose **Search large case**.
4. Read the excerpts and their locations. Use **Save original** to check the file. For a PDF citation, choose **Original PDF page**.

Search checks authenticated term indexes for the selected documents, then reads matching passage text. The local encoder can rank a bounded text-search shortlist. This is not a dense semantic index of the full case. A broad question can match too many passages; choose a document or make the question more specific. In the earlier 1.1 RC1 1 GiB test at runtime `5236770`, each full-case search took about 13 seconds; one-document search took less than a second. Your documents can take longer.

To write an answer, choose **Start included Qwen**, then **Write an answer with sources**. Qwen must be included in the complete office package. Check each citation. **Only one source is cited** means that the answer has no independent cited support. A quotation does not prove that a document is correct or applies to the person in the question.

For a CSV or spreadsheet, select the document, open **Check table column names**, select its table or sheet, and choose the row with column names. Choose **Use this row as column names**. Confirm each sheet separately. Unsupported table layouts remain searchable but cannot supply a written table answer.

## Save and reopen

1. Choose **Save large case backup**. Keep the ZIP in an appropriate local folder.
2. To restore it, use **Open a large case backup**. The app creates a separate case, checks original file hashes and rebuilds the passages.
3. Check the restored documents before removing an older browser copy.

Backups contain originals and your confirmed column choices. They do not contain the app or its model. Keep the app folder separately. Browser storage and backups are **unencrypted**. Browser storage can be cleared; keep your originals and a portable backup.

Use **Remove document** or **Remove this case from browser** only after you keep the originals or a backup. These controls remove the browser copy.

## A case over 1 GiB or 2,000 documents

Split the case into numbered parts. One part is one large case workspace.

1. Make one folder per part. Put no more than 1 GiB and 2,000 documents in each part. Keep a short list of which documents went in each part.
2. In the app, create one large case per part. Name each part clearly, for example "Case 24680135 — part 1 of 3".
3. Search each part separately. There is no search across parts. Ask the same question in each part and compare the passages.
4. Save a backup for each part. Keep the backups together.

A single file over 64 MiB has no import path. Split that file first — for example, split a long PDF into smaller parts — then import each part.
