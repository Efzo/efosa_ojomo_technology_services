import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

const require = createRequire(import.meta.url);
function load(file, mocks = {}, browser = undefined) {
  const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  } });
  const exports = {};
  new Function('require', 'exports', 'window', 'fetch', outputText)(
    (name) => name in mocks ? mocks[name] : require(name), exports, browser, browser?.fetch ?? fetch,
  );
  return exports;
}

test('the homepage editor restores unsaved edits after a failed request and saves through a stable URL', async () => {
  const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.com/admin/page-builder' });
  const previous = { window: globalThis.window, document: globalThis.document, IS_REACT_ACT_ENVIRONMENT: globalThis.IS_REACT_ACT_ENVIRONMENT };
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const content = load('src/lib/home-content.ts', { '@/data/homepage.json': require('../src/data/homepage.json') });
  let reloaded = false;
  let saved;
  const Editor = load('src/components/admin/HomeEditor.tsx', {
    'next/navigation': { useRouter: () => ({ refresh() {} }) },
    '@/lib/home-content': content,
  }, {
    sessionStorage: dom.window.sessionStorage,
    location: { reload() { reloaded = true; } },
    fetch: async (url, request) => {
      assert.equal(url, '/api/admin/homepage');
      assert.equal(request.method, 'POST');
      const input = JSON.parse(request.body);
      assert.equal(input.operation, 'save');
      if (!reloaded) throw new Error('Connection lost');
      saved = input;
      return Response.json({ success: true, id: 'home', message: 'Draft saved.' });
    },
  }).default;
  const mount = async (homepage) => {
    const root = createRoot(document.querySelector('#root'));
    await act(async () => root.render(createElement(Editor, {
      page: { id: 'home', content: homepage, metaTitle: null, metaDescription: null }, versions: [],
    })));
    return root;
  };
  const click = async (label) => {
    const button = [...document.querySelectorAll('button')].find((item) => item.textContent === label);
    assert.ok(button, label);
    await act(async () => button.click());
  };
  const changed = structuredClone(content.homeDefaults);
  changed.faq.items[0].a = 'Pending homepage changes';
  let root;
  try {
    root = await mount(changed);
    await click('Save draft');
    assert.match(document.querySelector('[role="status"]').textContent, /could not confirm the save/);
    await click('Reload editor and keep edits');
    assert.equal(reloaded, true);
    await act(async () => root.unmount());
    root = await mount(content.homeDefaults);
    await click('Restore unsaved homepage edits');
    assert.equal(saved, undefined);
    await click('Save draft');
    assert.equal(saved.content.faq.items[0].a, 'Pending homepage changes');
    assert.equal(dom.window.sessionStorage.length, 0);
  } finally {
    if (root) await act(async () => root.unmount());
    dom.window.close();
    Object.assign(globalThis, previous);
  }
});

test('homepage mutations require a same-origin request and an editing role', async () => {
  const origin = 'https://example.com';
  const content = load('src/lib/home-content.ts', { '@/data/homepage.json': require('../src/data/homepage.json') });
  let session;
  const operations = [];
  const { POST } = load('src/app/api/admin/homepage/route.ts', {
    'next-auth': { getServerSession: async () => session },
    '@/lib/auth': {},
    '@/lib/home-content': content,
    '@/lib/prisma': { prisma: { page: { findUnique: async ({ where }) => {
      assert.deepEqual(where, { slug: 'home' });
      return { id: 'homepage-id' };
    } } } },
    '@/app/actions/cms': {
      savePageDraft: async (draft) => { operations.push(draft); return { success: true }; },
      publishPage: async (id) => { operations.push(id); return { success: true }; },
    },
  });
  const send = (body, from = origin) => POST(new Request('https://internal.example.net/api/admin/homepage', {
    method: 'POST', headers: { origin: from, host: 'example.com', 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }));
  const draft = { operation: 'save', content: content.homeDefaults, metaTitle: 'Homepage', metaDescription: 'Description', id: 'another-page', slug: 'other' };
  assert.equal((await send(draft, 'https://other.example.com')).status, 403);
  assert.equal((await send(draft)).status, 401);
  session = { user: { role: 'VIEWER' } };
  assert.equal((await send(draft)).status, 403);
  assert.deepEqual(operations, []);

  session = { user: { role: 'EDITOR' } };
  assert.equal((await send(draft)).status, 200);
  assert.equal(operations.length, 1);
  assert.equal(operations[0].id, 'homepage-id');
  assert.equal(operations[0].slug, 'home');
  assert.equal((await send({ operation: 'publish' })).status, 200);
  assert.equal(operations[1], 'homepage-id');
});
