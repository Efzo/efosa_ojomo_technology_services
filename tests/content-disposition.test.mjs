import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const js = ts.transpileModule(readFileSync(new URL('../src/lib/content-disposition.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const exports = {};
new Function('exports', js)(exports);
const { contentDisposition } = exports;

test('macOS screenshot names produce a valid ASCII header that keeps the exact name', () => {
  const name = 'Screenshot 2026-12-15 at 7.05.15 PM.png';
  const header = contentDisposition('inline', name);
  assert.doesNotThrow(() => new Headers({ 'Content-Disposition': header }));
  assert.match(header, /^inline; filename="Screenshot 2026-12-15 at 7\.05\.15_PM\.png"; filename\*=UTF-8''/);
  assert.equal(decodeURIComponent(header.split("UTF-8''")[1]), name);
});

test('quotes, line breaks, and empty names cannot break the header', () => {
  for (const name of ['a"b.png', 'line\r\nbreak.pdf', "it's (final)*.docx", '']) {
    const header = contentDisposition('attachment', name);
    assert.doesNotThrow(() => new Headers({ 'Content-Disposition': header }));
    assert.ok(!/[\r\n]/.test(header));
    assert.equal(header.split('"').length, 3);
  }
});
