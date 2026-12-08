import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { act, createElement } from 'react';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

const require = createRequire(import.meta.url);

async function withServiceEditor({ services, templates = [], actions }, run) {
  const dom = new JSDOM('<div id="root"></div>');
  const previous = { window: globalThis.window, document: globalThis.document, IS_REACT_ACT_ENVIRONMENT: globalThis.IS_REACT_ACT_ENVIRONMENT };
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot } = require('react-dom/client');
  dom.window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  dom.window.HTMLDialogElement.prototype.close = function () { this.open = false; };
  const mocks = {
    '@/data/services': { serviceAliases: {}, services: templates },
  };
  const fetch = async (url, options) => {
    assert.equal(url, '/api/admin/services');
    assert.equal(options.method, 'POST');
    assert.ok(options.signal instanceof AbortSignal);
    const request = JSON.parse(options.body);
    const handler = actions[`${request.operation}Service`];
    return Response.json(await handler(request.service ?? request.id));
  };
  const source = readFileSync(new URL('../src/components/admin/ServiceEditor.tsx', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } });
  const exports = {};
  new Function('require', 'exports', 'fetch', outputText)((name) => name in mocks ? mocks[name] : require(name), exports, fetch);
  const root = createRoot(document.querySelector('#root'));
  const click = async (label) => {
    const button = [...document.querySelectorAll('button')].find((item) => item.textContent === label);
    assert.ok(button, label);
    await act(async () => button.click());
  };
  try {
    await act(async () => root.render(createElement(exports.default, { services })));
    await run({ click, window: dom.window });
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
    Object.assign(globalThis, previous);
  }
}

const template = {
  slug: 'test-service', title: 'Test service', shortDescription: 'A service summary',
  fullDescription: 'A detailed service description', targetAudience: 'Business owners', ctaText: 'Contact',
  problemsSolved: [], deliverables: [], engagementProcess: [],
};

test('deleting a service requires confirmation and keeps failures in the dialog', async () => {
  const service = { ...template, id: 'service-1', price: null, isPublished: true, metaTitle: null, metaDescription: null };
  const calls = [];
  const actions = { deleteService: async (id) => {
    calls.push(id);
    return calls.length === 1
      ? { success: false, message: 'Could not delete this service.' }
      : { success: true, message: 'Service deleted.' };
  } };
  await withServiceEditor({ services: [service], actions }, async ({ click }) => {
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
  });
});

test('manual service entry stays independent of optional templates', async () => {
  const calls = [];
  const actions = { createService: async (input) => {
    calls.push(input);
    return { success: true, message: 'Service saved.', service: { ...input, id: `new-service-${calls.length}`, metaTitle: null, metaDescription: null } };
  } };
  await withServiceEditor({ services: [], templates: [template], actions }, async ({ click, window }) => {
    const form = document.querySelector('form');
    const field = (label) => [...form.querySelectorAll('label')].find((item) => item.textContent.startsWith(label)).querySelector('input, textarea');
    const type = async (label, value) => {
      const input = field(label);
      await act(async () => {
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set.call(input, value);
        input.dispatchEvent(new window.Event('input', { bubbles: true }));
      });
    };
    const chooseTemplate = async () => {
      const select = form.querySelector('select');
      await act(async () => {
        select.value = template.slug;
        select.dispatchEvent(new window.Event('change', { bubbles: true }));
      });
    };
    assert.equal(field('Service title').value, '');
    await type('Service title', 'Café Website Design');
    await type('Short description', 'Website design for independent cafes.');
    await type('Best fit for', 'Cafe owners');
    await type('Full description', 'Design and build a site around your cafe and menu.');
    await chooseTemplate();
    assert.match(document.querySelector('dialog[open]').textContent, /Load service template/);
    await click('Cancel');
    assert.equal(field('Service title').value, 'Café Website Design');
    await click('Save draft');
    assert.equal(calls[0]?.slug, 'cafe-website-design');
    assert.equal(calls[0]?.isPublished, false);

    await chooseTemplate();
    assert.equal(document.querySelector('dialog'), null);
    assert.equal(field('Service title').value, template.title);
    assert.match(form.querySelector('[role="status"]').textContent, /template loaded/);
    assert.equal(calls.length, 1);

    await type('Service title', 'Edited template title');
    await chooseTemplate();
    await click('Load template');
    assert.equal(field('Service title').value, template.title);
    assert.equal(calls.length, 1);
    await click('Create & publish');
    assert.equal(calls[1]?.slug, template.slug);
    assert.equal(calls[1]?.isPublished, true);
    assert.equal(form.querySelector('a').getAttribute('href'), '/services/test-service');
  });
});

test('a failed create request restores the buttons and keeps the filled service form', async () => {
  const actions = { createService: async () => { throw new DOMException('Request expired', 'TimeoutError'); } };
  await withServiceEditor({ services: [], templates: [template], actions }, async ({ click, window }) => {
    const form = document.querySelector('form');
    const select = form.querySelector('select');
    await act(async () => {
      select.value = template.slug;
      select.dispatchEvent(new window.Event('change', { bubbles: true }));
    });
    await click('Create & publish');
    assert.match(form.querySelector('[role="status"]').textContent, /could not confirm/);
    assert.equal(form.querySelector('input').value, template.title);
    assert.equal(form.closest('fieldset').disabled, false);
  });
});
