// Blank what a PDF exported from Word says about its making, keeping its Title and Author.
//   node scripts/strip-pdf.mjs <in> <out>
// Run it on every resume export before it goes in public/resume/. Word adds its name, the dates and the subject, and
// writes the subject's & unescaped into the XMP, so that XML can't be parsed.
// Everything is overwritten in place, at the same length: the text, fonts, tags and links keep every byte, and every
// object stays at the offset the file's own table gives.
import { readFileSync, writeFileSync } from 'node:fs';

function fail(message) {
  console.error(`strip-pdf: ${message}`);
  process.exit(2);
}

const [input, output] = process.argv.slice(2);
if (!input || !output) fail('usage: node scripts/strip-pdf.mjs <in> <out>');
let pdf = readFileSync(input, 'latin1');

/** Overwrite an object's body, blanks filling what is left of its old length. */
function replaceBody(id, change) {
  const start = pdf.search(new RegExp(`(?<=[\\r\\n]${id} 0 obj)`));
  const end = pdf.indexOf('endobj', start);
  if (start < 0 || end < 0) fail(`object ${id} is not readable in ${input}`);
  const body = pdf.slice(start, end);
  pdf = pdf.slice(0, start) + change(body).padEnd(body.length - 2) + '\r\n' + pdf.slice(end);
}

const info = pdf.match(/\/Info\s+(\d+)\s+0\s+R/)?.[1] ?? fail(`no document details in ${input}`);
replaceBody(info, body => {
  const kept = ['Title', 'Author'].map(key =>
    body.match(new RegExp(`/${key}\\s*\\((?:[^()\\\\]|\\\\[\\s\\S]|\\([^()]*\\))*\\)`))?.[0] ?? fail(`no readable ${key} in ${input}`));
  return `\r\n<<${kept.join(' ')}>>`;
});

const catalog = pdf.match(/[\r\n](\d+) 0 obj\s*<<\s*\/Type\s*\/Catalog/)?.[1] ?? fail(`no readable catalog in ${input}`);
let xmp;
replaceBody(catalog, body => body.trimEnd().replace(/\/Metadata\s+(\d+)\s+0\s+R/, (entry, id) => { xmp = id; return ' '.repeat(entry.length); }));
if (xmp) replaceBody(xmp, () => '\r\nnull');

writeFileSync(output, pdf, 'latin1');
