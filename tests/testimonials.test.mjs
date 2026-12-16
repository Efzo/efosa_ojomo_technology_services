import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const js = ts.transpileModule(readFileSync(new URL('../src/lib/testimonials.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const exports = {};
new Function('exports', 'require', js)(exports, () => ({}));
const { hasTemplateText, publicTestimonials } = exports;
const real = { id: 'a', quote: 'Efosa gave our roadmap real focus.', name: 'Jane Smith', role: 'Head of Product', company: 'Acme', isPublished: true };

test('template text from the old editor is detected in any field', () => {
  assert.equal(hasTemplateText(real), false);
  for (const change of [{ quote: 'Approved client quote' }, { name: ' Client name ' }, { role: 'role' }, { company: 'Company' }]) assert.equal(hasTemplateText({ ...real, ...change }), true, JSON.stringify(change));
});

test('only visible testimonials with real text are shown publicly', () => {
  const items = [real, { ...real, id: 'b', isPublished: false }, { ...real, id: 'c', quote: 'Approved client quote' }];
  assert.deepEqual(publicTestimonials(items).map((item) => item.id), ['a']);
});
