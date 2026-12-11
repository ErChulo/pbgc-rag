'use strict';
// Scale story for the main workspace (B1, P1-7, P1-12):
// - per-file cap raised 5 MB -> 16 MB against a measured storage budget;
// - PDFs over 200 pages import their first 200 pages with the exact
//   skipped pages listed;
// - cases over 1 GiB / 2,000 documents split into numbered large-case
//   workspaces (see docs/LARGE-CASE-GUIDE.md).
const {test} = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {describePdfSkippedPages} = require('../assets/pdf.js');

function skipped(pages, reason) {
  return {extractionCoverage: {skippedPages: pages.map(page => ({page, reason}))}};
}

test('exact skipped-page list names every skipped page and its reason', () => {
  assert.equal(
    describePdfSkippedPages(skipped(Array.from({length: 50}, (_, i) => 201 + i), 'outside-selected-range')),
    'Pages 201–250 were not imported (outside the imported page window).');
  assert.equal(
    describePdfSkippedPages(skipped([12, 45, 46], 'page-character-budget')),
    'Pages 12, 45–46 were not imported (too much text on the page).');
  assert.equal(
    describePdfSkippedPages({extractionCoverage: {skippedPages: [
      {page: 12, reason: 'page-character-budget'},
      {page: 45, reason: 'dense-page-item-limit'},
      {page: 46, reason: 'dense-page-item-limit'},
    ]}}),
    'Page 12 was not imported (too much text on the page). Pages 45–46 were not imported (too many text items on the page).');
  assert.equal(
    describePdfSkippedPages(skipped([7], 'window-character-budget')),
    'Page 7 was not imported (the import text budget was reached).');
  assert.equal(
    describePdfSkippedPages(skipped([9], 'window-record-budget')),
    'Page 9 was not imported (the import record budget was reached).');
});

test('exact skipped-page list stays silent when nothing was skipped', () => {
  assert.equal(describePdfSkippedPages({extractionCoverage: {skippedPages: []}}), null);
  assert.equal(describePdfSkippedPages({extractionCoverage: {complete: true}}), null);
  assert.equal(describePdfSkippedPages(null), null);
  assert.equal(describePdfSkippedPages({}), null);
  // OCR page-budget skips are already listed by assets/pdf-ocr.js.
  assert.equal(describePdfSkippedPages(skipped([3, 4], 'ocr-page-budget')), null);
  // Malformed coverage never throws; a warning must not break an import.
  assert.equal(describePdfSkippedPages({extractionCoverage: {skippedPages: [{page: 'x', reason: 'outside-selected-range'}, null, {page: 5}]}}), null);
});

test('measured 16 MiB main-workspace storage budget: base64 + JSON + hash round-trip', {timeout: 60000}, async () => {
  // Mirrors assets/app.js storage: original bytes as base64 inside a JSON
  // workspace, then decode + SHA-256 on restore. The 16 MiB cap must fit
  // the 39 MiB portable JSON budget and the 40 MB package budget.
  const size = 16 * 1024 * 1024;
  const bytes = crypto.randomBytes(size);
  const started = Date.now();
  const heapBefore = process.memoryUsage().heapUsed;
  const source = {
    id: 'scale-measurement', name: 'synthetic-16mb.pdf',
    hash: crypto.createHash('sha256').update(bytes).digest('hex'),
    bytesBase64: bytes.toString('base64'), byteLength: bytes.length,
    records: [{text: 'Synthetic pension evidence 65', locator: {type: 'pdf-text-item', page: 1, item: 1}}],
    warnings: [],
  };
  const json = JSON.stringify({schemaVersion: 1, id: 'scale-case', name: 'scale case', sources: [source]});
  const restored = JSON.parse(json);
  const decoded = Buffer.from(restored.sources[0].bytesBase64, 'base64');
  const hash = crypto.createHash('sha256').update(decoded).digest('hex');
  const elapsed = Date.now() - started;
  const heapDeltaMB = (process.memoryUsage().heapUsed - heapBefore) / 1024 / 1024;
  process.stdout.write(`scale-storage: json=${(json.length / 1024 / 1024).toFixed(1)} MiB elapsed=${elapsed} ms heapDelta=${heapDeltaMB.toFixed(1)} MiB\n`);
  assert.equal(hash, source.hash, 'restored bytes must hash to the original');
  assert.ok(json.length < 39 * 1024 * 1024, `16 MiB source JSON (${(json.length / 1024 / 1024).toFixed(1)} MiB) must fit the 39 MiB portable budget`);
  assert.ok(elapsed < 5000, `16 MiB round-trip took ${elapsed} ms`);
  assert.ok(heapDeltaMB < 500, `16 MiB round-trip heap delta was ${heapDeltaMB.toFixed(1)} MiB`);
});
