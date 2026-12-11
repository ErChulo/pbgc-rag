'use strict';
// Synthetic long-PDF builders for scale tests. No real case data.
// buildPdf(pages, junkBytes) returns a Buffer holding a minimal valid PDF
// with one short text line per page. junkBytes adds one unreferenced stream
// object so the file can exceed the old 5 MB cap without adding text.
function buildPdf(pages, junkBytes = 0) {
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  const kids = [];
  for (let page = 1; page <= pages; page++) {
    const id = objects.length + 1;
    const stream = `BT /F1 12 Tf 72 720 Td (Synthetic plan page ${page}) Tj ET`;
    kids.push(id + ' 0 R');
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${id + 1} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  }
  objects[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${pages} >>`;
  if (junkBytes > 0) {
    const junk = 'x'.repeat(junkBytes);
    objects.push(`<< /Length ${junk.length} >>\nstream\n${junk}\nendstream`);
  }
  let text = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(text));
    text += (i + 1) + ' 0 obj\n' + objects[i] + '\nendobj\n';
  }
  const xref = Buffer.byteLength(text);
  text += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n';
  for (const offset of offsets.slice(1)) text += String(offset).padStart(10, '0') + ' 00000 n \n';
  text += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  return Buffer.from(text);
}

// A grid of short on-page text items, so total characters exceed the
// 2,000,000 extraction budget while the page count stays inside the
// 200-page window and records stay under 50,000. (Long single text items
// do not work: PDF.js returns only a short prefix of a very long literal
// string, and text placed off the page is not extracted.)
function buildDensePdf(pages) {
  const cols = 3, colX = [10, 190, 370], rows = 95, charsPerItem = 50;
  const itemsPerPage = cols * rows; // 285 items x 50 chars = 14,250 chars/page.
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  const kids = [];
  for (let page = 1; page <= pages; page++) {
    const id = objects.length + 1;
    let ops = '';
    for (let item = 0; item < itemsPerPage; item++) {
      const col = item % cols, row = Math.floor(item / cols);
      const line = ('Synthetic pension text ' + page + '.' + item + ' ').repeat(3).slice(0, charsPerItem);
      ops += `BT /F1 6 Tf ${colX[col]} ${780 - row * 8} Td (${line}) Tj ET `;
    }
    const stream = ops;
    kids.push(id + ' 0 R');
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${id + 1} 0 R >>`,
      `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`);
  }
  objects[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${pages} >>`;
  let text = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(text));
    text += (i + 1) + ' 0 obj\n' + objects[i] + '\nendobj\n';
  }
  const xref = Buffer.byteLength(text);
  text += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n';
  for (const offset of offsets.slice(1)) text += String(offset).padStart(10, '0') + ' 00000 n \n';
  text += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  return Buffer.from(text);
}

module.exports = {buildPdf, buildDensePdf};
