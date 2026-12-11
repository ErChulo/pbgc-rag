# 1.1 RC2 office package

This is the 1.1 RC2 office package (tag `v1.1.0-rc.2` at `a347539`). It contains Qwen2.5 1.5B Instruct Q3_K_S. It replaces the earlier 0.8 larger-model package. Keep different app versions in separate folders.

Download **PBGC-RAG-1.1-rc2-office.zip** (about 741 MB) from the [1.1 RC2 release page](https://github.com/ErChulo/pbgc-rag/releases/tag/v1.1.0-rc.2), extract it, and open **index.html**. Optional: compare its SHA-256 value with **SHA256SUMS.txt** on the same page.

Note: the ZIP is built from the tagged tree, so some labels and documents inside the package still read **1.1 RC1**. That is this RC2 package; the inside labels lag the release name.

The welcome guide walks through starting **Qwen**, adding documents and asking a first question. Qwen is already included and starts from the package's local files: **no model picker, model download or technical setup is needed**. English scanned-PDF recognition assets, sentence encoder, runtimes and licenses are included too.

Keep all extracted folders together. No terminal, Python, installation, local server or internet connection is needed at the office. All processing stays on the computer. Save a case file before closing the app.

Office CI is green at the tagged head `a347539` ([run 48786878928](https://github.com/ErChulo/pbgc-rag/actions/runs/48786878928)). The office test on a real desktop is still open. Read the source passages supplied with answers and check machine-read scan text against the original page.

The independent development build is not an approved PBGC product. Authoritative PBGC interpretation and actual workplace browser approval remain separate acceptance gates.

Included in 1.1: view original PDF pages inside the evidence reader, navigate/zoom and save unchanged originals. Active PDF content and annotations are excluded from the preview. No extra download or setup is needed.

The 1 GiB scale test passed on build `0ff9f09` ([run 48771826755](https://github.com/ErChulo/pbgc-rag/actions/runs/48771826755): exactly 1 GiB, 256 sources, a real Qwen answer, and a full restore of 256/256 originals, on Ubuntu and Windows). `a347539` is wording-only after that run; no 1 GiB run is claimed for the exact tagged head. The earlier full six-job pass at runtime `5236770` is 1.1 RC1 evidence only; see the [exact RC1 test record](evidence/audit-5236-public-ci-status.json). Still open: the office test on a real desktop, and search across split case parts.
