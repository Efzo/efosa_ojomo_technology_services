import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { act, createElement } from 'react';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

const require = createRequire(import.meta.url);

async function withServiceEditor({ services, actions }, run) {
  const dom = new JSDOM('<div id="root"></div>');
  const previous = { window: globalThis.window, document: globalThis.document, IS_REACT_ACT_ENVIRONMENT: globalThis.IS_REACT_ACT_ENVIRONMENT };
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot } = require('react-dom/client');
  dom.window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  dom.window.HTMLDialogElement.prototype.close = function () { this.open = false; };
  const mocks = {
    '@/data/services': { serviceAliases: {} },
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
    const type = async (label, value) => {
      const field = [...document.querySelectorAll('form label')].find((item) => item.textContent.startsWith(label));
      assert.ok(field, label);
      const input = field.querySelector('input, textarea');
      await act(async () => {
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set.call(input, value);
        input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
      });
    };
    await run({ click, type });
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
    Object.assign(globalThis, previous);
  }
}

const serviceFields = {
  slug: 'test-service', title: 'Test service', shortDescription: 'A service summary',
  fullDescription: 'A detailed service description', targetAudience: 'Business owners', ctaText: 'Contact',
  problemsSolved: [], deliverables: [], engagementProcess: [],
};

test('deleting a service requires confirmation and keeps failures in the dialog', async () => {
  const service = { ...serviceFields, id: 'service-1', price: null, isPublished: true, metaTitle: null, metaDescription: null };
  const calls = [];
  const actions = { deleteService: async (id) => {
    calls.push(id);
    return calls.length === 1
      ? { success: false, message: 'Could not delete this service.' }
      : { success: true, message: 'Service deleted.' };
  } };
  await withServiceEditor({ services: [service], actions }, async ({ click }) => {
    await act(async () => document.querySelector('summary').click());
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

test('saved services can be collapsed and show save results beside their own controls', async () => {
  const service = { ...serviceFields, id: 'service-1', price: null, isPublished: true, metaTitle: null, metaDescription: null };
  const actions = { updateService: async () => ({ success: true, message: 'Service saved.' }) };
  await withServiceEditor({ services: [service], actions }, async ({ click }) => {
    const card = document.querySelector('details');
    const summary = card.querySelector('summary');
    assert.equal(card.open, false);
    assert.equal(summary.textContent, service.title);

    await act(async () => summary.click());
    assert.equal(card.open, true);
    await click('Save service');
    assert.equal(card.querySelector('[role="status"]').textContent, 'Saved successfully.');

    await click('Collapse');
    assert.equal(card.open, false);
    assert.match(summary.textContent, /Saved/);
    assert.equal(document.activeElement, summary);
    await click('Create new service');
    assert.ok(document.querySelector('form'));
  });
});

async function fillService(type, title) {
  await type('Service title', title);
  await type('Short description', 'Website design for independent cafes.');
  await type('Best fit for', 'Cafe owners');
  await type('Full description', 'Design and build a site around your cafe and menu.');
}

test('Create new service opens a blank form for drafting or publishing', async () => {
  const calls = [];
  const actions = { createService: async (input) => {
    calls.push(input);
    return { success: true, message: 'Service saved.', service: { ...input, id: `new-service-${calls.length}`, metaTitle: null, metaDescription: null } };
  } };
  await withServiceEditor({ services: [], actions }, async ({ click, type }) => {
    assert.equal(document.querySelector('form'), null);
    await click('Create new service');
    const form = document.querySelector('form');
    assert.equal(form.querySelector('input').value, '');
    assert.equal(form.querySelector('select'), null);
    await fillService(type, 'Café Website Design');
    await click('Save draft');
    assert.equal(calls[0]?.slug, 'cafe-website-design');
    assert.equal(calls[0]?.isPublished, false);
    assert.equal(form.querySelector('input').value, '');
    await fillService(type, 'Café Website Maintenance');
    await type('Problems solved', 'Outdated menus');
    await type('Deliverables', ' Site audit \n\nUpdate plan\n');
    await type('Engagement process', 'Review\nPlan');
    await type('SEO title', 'Website maintenance for cafés');
    await type('SEO description', 'Keep your café website current.');
    await click('Hide new service form');
    assert.equal(document.querySelector('form'), null);
    await click('Create new service');
    assert.equal(document.querySelector('form input').value, 'Café Website Maintenance');
    await click('Create & publish');
    assert.equal(calls[1]?.slug, 'cafe-website-maintenance');
    assert.equal(calls[1]?.isPublished, true);
    assert.deepEqual(calls[1]?.problemsSolved, ['Outdated menus']);
    assert.deepEqual(calls[1]?.deliverables, ['Site audit', 'Update plan']);
    assert.deepEqual(calls[1]?.engagementProcess, ['Review', 'Plan']);
    assert.equal(calls[1]?.metaTitle, 'Website maintenance for cafés');
    assert.equal(calls[1]?.metaDescription, 'Keep your café website current.');
    assert.equal(document.querySelector('form a').getAttribute('href'), '/services/cafe-website-maintenance');
  });
});

test('a failed create request restores the buttons and keeps the filled service form', async () => {
  const actions = { createService: async () => { throw new DOMException('Request expired', 'TimeoutError'); } };
  await withServiceEditor({ services: [], actions }, async ({ click, type }) => {
    await click('Create new service');
    await fillService(type, 'Café Website Design');
    const form = document.querySelector('form');
    await click('Create & publish');
    assert.match(form.querySelector('[role="status"]').textContent, /could not confirm/);
    assert.equal(form.querySelector('input').value, 'Café Website Design');
    assert.equal(form.closest('fieldset').disabled, false);
  });
});
