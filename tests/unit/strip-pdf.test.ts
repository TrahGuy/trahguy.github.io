import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

// Scratch files live in node_modules/.cache (never committed) and are overwritten on every run.
const dir = 'node_modules/.cache/strip-pdf-test';
const strip = (...args: string[]) => spawnSync(process.execPath, ['scripts/strip-pdf.mjs', ...args], { encoding: 'utf8' });

const page = '3 0 obj\r\n<</Type/Page/A<</S/URI/URI(https://example.com/)>>>>\r\nendobj\r\n';
const word = (info: string) => '%PDF-1.7\r\n1 0 obj\r\n<</Type/Catalog/Lang(en-US) /Metadata 5 0 R/ViewerPreferences 6 0 R>>\r\nendobj\r\n'
  + `${page}4 0 obj\r\n<<${info}>>\r\nendobj\r\n`
  // Word leaves the & of a subject unescaped, which breaks the XML
  + '5 0 obj\r\n<</Type/Metadata/Subtype/XML/Length 40>>\r\nstream\r\n<?xpacket begin=""?>Games & Videos<?xpacket\r\nendstream\r\nendobj\r\n'
  + '6 0 obj\r\n<</DisplayDocTitle true>>\r\nendobj\r\ntrailer\r\n<</Root 1 0 R/Info 4 0 R>>\r\n%%EOF';

beforeAll(() => { mkdirSync(dir, { recursive: true }); });

test("blanks Word's document details and XMP in place, and keeps the title, the author and every other byte", () => {
  const source = word('/Title(CV \\(2026\\) (new)) /Author(A Person) /Subject(Games & Videos) /Creator(Word) /ModDate(D:2026)');
  writeFileSync(`${dir}/in.pdf`, source, 'latin1');
  const r = strip(`${dir}/in.pdf`, `${dir}/out.pdf`);
  expect(r.status, r.stderr).toBe(0);
  const out = readFileSync(`${dir}/out.pdf`, 'latin1');
  expect(out).toContain('<</Title(CV \\(2026\\) (new)) /Author(A Person)');
  expect(out).not.toMatch(/Subject|Creator|ModDate|Metadata|xpacket|Games|Word/);
  // Same length, and a changed byte is only ever a blank, the new end of the details or the null left for the XMP:
  // so every object stays at the offset the file's own table gives.
  expect(out).toHaveLength(source.length);
  for (const part of [page, '6 0 obj', 'trailer']) expect(out.indexOf(part)).toBe(source.indexOf(part));
});

test('refuses a PDF whose title or author it cannot read, and writes nothing over it', () => {
  writeFileSync(`${dir}/bad.pdf`, word('/Title(CV) /Subject(x)'), 'latin1');
  writeFileSync(`${dir}/kept.pdf`, 'before');
  const r = strip(`${dir}/bad.pdf`, `${dir}/kept.pdf`);
  expect(r.status).toBe(2);
  expect(r.stderr).toMatch(/Author/);
  expect(readFileSync(`${dir}/kept.pdf`, 'utf8')).toBe('before');
});
