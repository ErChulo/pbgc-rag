# Use PBGC-RAG

This guide is for **1.1 RC2** (tag `v1.1.0-rc.2` at `a347539`), a candidate for controlled office testing. Office CI is green at that tagged head ([run 48786878928](https://github.com/ErChulo/pbgc-rag/actions/runs/48786878928)). The 1 GiB scale test passed on build `0ff9f09` ([run 48771826755](https://github.com/ErChulo/pbgc-rag/actions/runs/48771826755): exactly 1 GiB, 256 sources, a real Qwen answer, full restore 256/256, Ubuntu and Windows). `a347539` is wording-only after that run; no 1 GiB run is claimed for the exact tagged head. Still open: the office test on a real desktop, and search across split case parts. Keep earlier app versions in their own folders. See the [large-case guide](LARGE-CASE-GUIDE.md) and [full user guide](USER-GUIDE.md). The earlier six-job pass at `5236770` is [1.1 RC1 evidence only](evidence/audit-5236-public-ci-status.json).

PBGC-RAG helps you find information in documents and check the source of an answer. It runs on your computer. It does not send your documents or questions to a service.

## Open the app

1. Open the [1.1 RC2 release page](https://github.com/ErChulo/pbgc-rag/releases/tag/v1.1.0-rc.2). Under **Assets**, download **PBGC-RAG-1.1-rc2-office.zip** (about 741 MB). Optional: compare its SHA-256 value with **SHA256SUMS.txt** on the same page.
2. Extract the ZIP.
3. Open the extracted app folder. Keep **index.html**, **assets**, **vendor** and **models** together. Double-click **index.html** from that folder.
4. Choose **Get started**, then **Start Qwen**.
5. Wait for the ready message. Follow the guide to add documents.

The app download is about 741 MB; allow 4 GB of free disk space for download and extraction. Your documents, local indexes and case backups need additional disk space. The target computer has 16 GB of RAM. The release page does not expire.

Note: the ZIP is built from the tagged tree, so some labels and documents inside the package still read **1.1 RC1**. That is this RC2 package; the inside labels lag the release name.

Qwen is the included local assistant. You do not need to find a model file, install software, open a terminal or run a server. Model startup can take time on the local CPU. The app shows progress and lets you cancel.

Use the complete office ZIP. The source-code ZIP and small core ZIP omit the included Qwen files. This candidate includes Qwen2.5 1.5B Instruct Q3_K_S. Check every answer against its source.

## Use hundreds of documents

1. Open **Case**. Choose **Open a large case workspace**.
2. Enter a case name and choose **Create large case**.
3. Choose **Add case documents**. Read the import errors and coverage notes.
4. Enter a specific question. Use **Find source passages** first. Choose **Write an answer with sources** when Qwen is ready.
5. Open the cited source to check the text or value.
6. Choose **Save large case backup**. To restore that ZIP, choose **Open a large case backup**.

Use the large-case workspace for hundreds of documents, up to its configured 1 GiB limit. Include a plan name, participant ID or field in your question. Very broad questions can need a narrower document selection. See the [large-case guide](LARGE-CASE-GUIDE.md) for format limits, table setup and backup steps. Browser storage and case backups are unencrypted.

## Ask your first question

1. Add a document, or choose the supplied example to learn the controls.
2. Open **Ask**. Type one short question, such as **What is the normal retirement age?**
3. Ask the question. Wait for the result.
4. Select **View evidence**. Read the supporting text and nearby records.
5. For a PDF, choose **Original PDF page** to check the saved page.

A case keeps documents together. Questions use the selected case or reference library. You do not need a field dictionary, official template or approved actuarial rule to use this flow.

Each written answer must pass source checks. If the app cannot support an answer, it says so. If sources appear to disagree, read both before deciding what to use. A citation does not prove that the answer applies to a particular person or date.

## Ask separate questions

1. In **Ask your documents**, write the first question.
2. Choose **Add another question**. Enter **Question 2**. You can add **Question 3**. Use different questions when you search the same documents.
3. For separate results, ask one fact in each box. For example, ask about the retirement age in one box and the case file retention period in another.
4. Choose **Ask questions**. The app checks the questions one at a time.
5. Read the result and sources for each question. Some questions can have supported answers while others need more evidence or source review.

Each question gets its own search and source checks. An answer can come from a different document. This does not create a free-form combined report or decide which conflicting provision governs.

## Ask about one document

1. Below the question, open **Documents: All documents**.
2. In **Documents for this question**, choose one file. Leave **All documents** selected to search the case.
3. Ask the question. Check **Searched:** in the result, then open its evidence.

To check the same fact in two files, add a second question. Enter the same question in both boxes. Choose the first file for Question 1 and the second file for Question 2. Each result has its own sources.

The same question must search a different document selection in each box. This prevents duplicate requests. Choosing one file narrows the search. It does not decide which provision applies or which file has priority. To look for a possible conflict across the case, choose **All documents**.

Changing a document choice clears the old result. Switching cases clears all question choices. If a chosen file is removed or has no readable text, check it under **Documents** and select a readable file. The app does not expand that search to other files without your choice.

## Read passages without Qwen

Choose the source-passage answer mode to read retrieved document text. You can do this without starting Qwen. Use **Search** when you want to find a word or phrase. Open a result to read its source.

## Save and reopen your work

1. Choose **Save & reopen**.
2. Save a case file before closing the app.
3. To return later, open the app and select the case file you saved.
4. Read the restore summary beside the file picker. Check the case name and document count.

The case file contains original documents and saved case data. Browser recovery is best effort; keep the case file yourself. Starting Qwen again reads the same included model files. No new model download is needed.

## Check scanned PDFs

The first-run guide enables scanned-page reading. In the document workspace, enable it before adding an image-only PDF if it is off. If a PDF has no readable text, its entry offers **Read scanned pages**.

English recognition files are included. Machine-read words and numbers can be wrong. Check them against **Original PDF page**. To read an image area on a page that also has selectable text, open **Original PDF page**, go to that page and choose **Read text from this page**. **Cancel reading** keeps earlier text.

## Check an original file

Open **View evidence** or **View source**. For a PDF, choose **Original PDF page**. Navigate or zoom, then return to **Extracted text**. Interactive content and annotations are not shown.

**Save original** downloads the unchanged file. **Source details** contains optional technical checks such as the file hash. You do not need those numbers to read or check a source.

## If you need help

- **Qwen is not ready:** Start it from the guide or Ask screen. Source passages remain available.
- **You cancelled a question:** Start Qwen again when prompted. The included model files remain on disk.
- **No supported answer:** Ask about one fact. Use words from the document. Check **Searched:** and confirm that the needed document is included. Read the retrieved passages.
- **A selected document cannot be searched:** Check it under **Documents**. Add readable text or choose another file. Choose **All documents** yourself if you want a wider search.
- **The package is incomplete:** Extract the complete office ZIP again. Keep its folders beside **index.html**. Do not import model files as documents.

PBGC-RAG is an independent project, not an official Pension Benefit Guaranty Corporation (PBGC) product. Its answers are review aids. Synthetic fixtures belong in the public repository and remote development environment; your local case documents do not belong there.

## Tables and combined facts in the 1.1 RC2 candidate

For CSV and Excel, confirm the column-name row in **Documents** before asking about a cell. Table answers show literal labels and values. Formulas, missing cells and unverified merged layouts are excluded. SQLite uses its stored column names.

To ask two independent facts in one result, write two full questions: **What is the normal retirement age? How long are case files kept?** Each fact must have its own source. The app does not decide how separate rules apply together.
