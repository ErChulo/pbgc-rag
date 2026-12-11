# 1.1 RC1 office package

This is the 1.1 RC1 office package. It contains Qwen2.5 1.5B Instruct Q3_K_S. It replaces the earlier 0.8 larger-model package. Keep different app versions in separate folders.

Download **PBGC-RAG-1.1-rc1-office.zip** from the [1.1 RC1 release page](https://github.com/ErChulo/pbgc-rag/releases/tag/v1.1.0-rc.1), extract it, and open **index.html**.

The welcome guide walks through starting **Qwen**, adding documents and asking a first question. Qwen is already included and starts from the package's local files: **no model picker, model download or technical setup is needed**. English scanned-PDF recognition assets, sentence encoder, runtimes and licenses are included too.

Keep all extracted folders together. No terminal, Python, installation, local server or internet connection is needed at the office. All processing stays on the computer. Save a case file before closing the app.

The complete package must pass real Qwen inference and scanned-PDF tests with actual file URLs and browser networking disabled on Windows and Ubuntu before this release is published. Its uploaded/downloaded ZIP bytes are checked against the tested artifact. Read the source passages supplied with answers and check machine-read scan text against the original page.

The independent development build is not an approved PBGC product. Authoritative PBGC interpretation and actual workplace browser approval remain separate acceptance gates.

Included in 1.1: view original PDF pages inside the evidence reader, navigate/zoom and save unchanged originals. Active PDF content and annotations are excluded from the preview. No extra download or setup is needed.

The 1 GiB scale test passed on the previous build (`b674bca`, GitHub Actions run 48756391579). This build changes code after that run and has not had its own 1 GiB run. The last full six-job pass is for runtime `5236770`; see the [exact test record](evidence/audit-5236-public-ci-status.json).
