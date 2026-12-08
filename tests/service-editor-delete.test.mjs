import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

const require = createRequire(import.meta.url);

test('deleting a service requires confirmation and keeps failures in the dialog', async () => {
  const dom = new JSDOM('<div id="root"></div>');
  const previous = { window: globalThis.window, document: globalThis.document, IS_REACT_ACT_ENVIRONMENT: globalThis.IS_REACT_ACT_ENVIRONMENT };
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true });
  dom.window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  dom.window.HTMLDialogElement.prototype.close = function () { this.open = false; };
  const service = {
    id: 'service-1', slug: 'test-service', title: 'Test service', shortDescription: 'A service summary',
    fullDescription: 'A detailed service description', targetAudience: 'Business owners', ctaText: 'Contact',
    price: null, isPublished: true, problemsSolved: [], deliverables: [], engagementProcess: [],
    metaTitle: null, metaDescription: null,
  };
  const calls = [];
  const mocks = {
    '@/data/services': { serviceAliases: {}, services: [] },
    '@/app/actions/cms': { deleteService: async (id) => {
      calls.push(id);
      return calls.length === 1
        ? { success: false, message: 'Could not delete this service.' }
        : { success: true, message: 'Service deleted.' };
    } },
  };
  const source = readFileSync(new URL('../src/components/admin/ServiceEditor.tsx', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } });
  const exports = {};
  new Function('require', 'exports', outputText)((name) => name in mocks ? mocks[name] : require(name), exports);
  const root = createRoot(document.querySelector('#root'));
  const click = async (label) => {
    const button = [...document.querySelectorAll('button')].find((item) => item.textContent === label);
    assert.ok(button, label);
    await act(async () => button.click());
  };
  try {
    await act(async () => root.render(createElement(exports.default, { services: [service] })));
    await click('Delete');
    assert.match(document.querySelector('dialog[open]').textContent, /Test service/);
    await click('Cancel');
    assert.equal(document.querySelector('dialog'), null);
    assert.deepEqual(calls, []);

    await click('Delete');
    await click('Delete service');
    assert.match(document.querySelector('dialog[open] [role="alert"]').textContent, /Could not delete/);
    await click('Delete service');
    assert.deepEqual(calls, ['service-1', 'service-1']);
    assert.equal(document.querySelector('dialog'), null);
    assert.equal(document.querySelector('[role="status"]').textContent, 'Service deleted.');
    assert.ok(![...document.querySelectorAll('button')].some((button) => button.textContent === 'Delete'));
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
    Object.assign(globalThis, previous);
  }
});
