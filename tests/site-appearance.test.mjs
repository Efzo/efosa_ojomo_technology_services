import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';
import { act, createElement } from 'react';
import { JSDOM } from 'jsdom';

const require = createRequire(import.meta.url);
function load(file, mocks = {}) {
  const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const exports = {};
  new Function('require', 'exports', js)((id) => id in mocks ? mocks[id] : require(id), exports);
  return exports;
}
const appearance = load('src/lib/site-appearance.ts');
const { companyLogosKey, pageImagesKey } = appearance;

test('appearance reads legacy Settings records, tolerates invalid entries, and preserves explicit image removal', () => {
  const logos = [{ logoUrl: '/api/media/company-one' }, { name: 'Invalid', logoUrl: 'javascript:alert(1)' }];
  assert.deepEqual(appearance.readCompanyLogos(JSON.stringify(logos)), [{ name: '', alt: '', logoUrl: '/api/media/company-one' }]);
  assert.deepEqual(appearance.readCompanyLogos('malformed'), []);
  assert.equal(appearance.readPageImages(undefined).home.url, '/photos/Efzo_Consultant.png');
  assert.deepEqual(appearance.readPageImages({}), {});
  assert.equal(appearance.adminImageSrc('/api/media/company-one'), '/api/admin/media/company-one');
});

test('owner can publish validated page images and logos with a single audited write per save', async () => {
  let role = 'EDITOR';
  let assets = 0;
  const writes = [];
  const refreshes = [];
  const route = load('src/app/api/admin/site-appearance/route.ts', {
    'next-auth': { getServerSession: async () => ({ user: { id: 'user', role } }) },
    'next/cache': { revalidatePath: (...args) => refreshes.push(args), revalidateTag: (...args) => refreshes.push(args) },
    '@/lib/auth': {}, '@/lib/public-cache': { PUBLIC_CONTENT_TAG: 'public' },
    '@/lib/site-appearance': appearance, '@/lib/blog-image-upload': { blogImageTypes: ['image/png'] },
    '@/lib/site-settings': { isSiteSettingsDatabaseReady: () => true },
    '@/lib/prisma': { prisma: {
      mediaAsset: { count: async () => assets },
      siteSetting: { upsert: ({ create }) => create },
      auditEvent: { create: ({ data }) => data },
      $transaction: async (operations) => writes.push(operations),
    } },
  });
  const logos = [{ logoUrl: '/api/media/company-one' }];
  const images = { home: { url: '/photos/Efzo_Consultant.png', placement: 'background' } };
  const save = (section, value, origin = 'https://portfolio.test') => route.POST(new Request('https://portfolio.test/api/admin/site-appearance', {
    method: 'POST', headers: { origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ section, value }),
  }));

  assert.equal((await save('logos', logos)).status, 403);
  role = 'OWNER';
  assert.equal((await save('logos', logos, 'https://another.test')).status, 403);
  assert.equal((await save('logos', logos)).status, 400);
  assert.equal(writes.length, 0);
  assets = 1;
  assert.equal((await save('logos', logos)).status, 200);
  assert.equal((await save('images', images)).status, 200);
  assert.deepEqual(writes.map(([record, audit]) => [record.key, audit.target]), [[companyLogosKey, companyLogosKey], [pageImagesKey, pageImagesKey]]);
  assert.deepEqual(refreshes.slice(-2), [['public', { expire: 0 }], ['/', 'layout']]);
});

test('private Blob access requires a matching saved page image or logo', async () => {
  const records = new Map();
  let reads = 0;
  const legacyUrl = 'https://store.private.blob.vercel-storage.com/photo.png';
  const route = load('src/app/api/media/[id]/route.ts', {
    '@/lib/site-appearance': appearance,
    '@vercel/blob': { get: async () => { reads++; return { statusCode: 200, stream: new ReadableStream({ start(controller) { controller.close(); } }) }; } },
    '@/lib/prisma': { prisma: {
      caseStudy: { findFirst: async () => null }, blogPost: { findFirst: async () => null }, page: { findFirst: async () => null },
      siteSetting: { findUnique: async ({ where }) => records.get(where.key) },
      mediaAsset: { findUnique: async () => ({ mimeType: 'image/png', url: legacyUrl, storageKey: 'photo' }) },
    } },
  });
  const request = () => route.GET(new Request('https://portfolio.test/api/media/photo'), { params: Promise.resolve({ id: 'photo' }) });
  records.set(pageImagesKey, { value: { about: { url: '/api/media/photo-other' } } });
  assert.equal((await request()).status, 404);
  assert.equal(reads, 0);
  records.set(pageImagesKey, { value: { about: { url: '/api/media/photo' } } });
  assert.equal((await request()).status, 200);
  records.delete(pageImagesKey);
  records.set(companyLogosKey, { value: JSON.stringify([{ logoUrl: legacyUrl }]) });
  assert.equal((await request()).status, 200);
  records.delete(companyLogosKey);
  assert.equal((await request()).status, 404);
  assert.equal(reads, 2);
});

test('saving logos identifies and opens the incomplete row, then saves the full list after an image is attached', async () => {
  const dom = new JSDOM('<div id="root"></div>');
  const previous = { window: globalThis.window, document: globalThis.document, IS_REACT_ACT_ENVIRONMENT: globalThis.IS_REACT_ACT_ENVIRONMENT };
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot } = require('react-dom/client');
  const calls = [];
  const editor = load('src/components/admin/TrustLogosEditor.tsx', {
    '@/lib/site-appearance': appearance,
    '@/components/admin/SiteImagePicker': {
      __esModule: true,
      default: ({ onChange }) => createElement('button', { onClick: () => onChange('/api/media/replacement', 'Company logo') }, 'Attach test image'),
      saveSiteAppearance: async (...args) => { calls.push(args); return 'Company logos saved.'; },
    },
  }).default;
  const root = createRoot(document.querySelector('#root'));
  const original = { name: 'First company', logoUrl: '/api/media/original', alt: '' };
  try {
    await act(async () => root.render(createElement(editor, {
      logos: [original, { name: 'Second company', logoUrl: '', alt: '' }],
      assets: [],
      canEdit: true,
    })));
    const [first, second] = document.querySelectorAll('details');
    const save = [...document.querySelectorAll('button')].find((item) => item.textContent === 'Save company logos');
    assert.match(first.querySelector('summary').textContent, /Image selected/);
    assert.match(second.querySelector('summary').textContent, /Image needed/);
    await act(async () => save.click());
    assert.match(document.querySelector('[role="alert"]').textContent, /Second company/);
    assert.equal(second.open, true);
    assert.equal(document.activeElement, second.querySelector('summary'));
    assert.deepEqual(calls, []);

    await act(async () => second.querySelector('button').click());
    await act(async () => save.click());
    assert.deepEqual(calls, [['logos', [original, { name: 'Second company', logoUrl: '/api/media/replacement', alt: 'Company logo' }]]]);
    assert.equal(document.querySelector('[role="status"]').textContent, 'Company logos saved.');
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
    Object.assign(globalThis, previous);
  }
});

test('page images report the changed section only after save succeeds and prevent an empty save', async () => {
  const dom = new JSDOM('<div id="root"></div>');
  const previous = { window: globalThis.window, document: globalThis.document, IS_REACT_ACT_ENVIRONMENT: globalThis.IS_REACT_ACT_ENVIRONMENT };
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot } = require('react-dom/client');
  const calls = [];
  const editor = load('src/components/admin/PageImagesEditor.tsx', {
    '@/lib/site-appearance': appearance,
    '@/components/admin/ImageFramingEditor': {
      __esModule: true,
      default: ({ onChange }) => createElement('button', {
        onClick: () => onChange({
          desktop: { ...appearance.defaultImageFrame('split'), mode: 'portrait', zoom: 125, y: 0 },
          mobile: { ...appearance.defaultImageFrame('split'), size: 85 },
        }),
      }, 'Frame test screenshot'),
    },
    '@/components/admin/SiteImagePicker': {
      __esModule: true,
      default: ({ onChange }) => createElement('button', { onClick: () => onChange('/api/media/screenshot', 'Office') }, 'Attach test screenshot'),
      saveSiteAppearance: async (...args) => { calls.push(args); if (calls.length === 1) throw Error('Try again.'); },
    },
  }).default;
  const root = createRoot(document.querySelector('#root'));
  try {
    await act(async () => root.render(createElement(editor, { images: appearance.defaultPageImages, assets: [], canEdit: true })));
    const save = [...document.querySelectorAll('button')].find((button) => button.textContent === 'Save page images');
    const owner = [...document.querySelectorAll('details')].find((row) => row.textContent.startsWith('Business Owner landing page hero'));
    assert.equal(save.disabled, true);
    assert.match(owner.querySelector('summary').textContent, /No custom image/);
    await act(async () => owner.querySelector('button').click());
    await act(async () => [...owner.querySelectorAll('button')].find((item) => item.textContent === 'Frame test screenshot').click());
    assert.match(owner.querySelector('summary').textContent, /Unsaved change/);
    await act(async () => save.click());
    assert.match(document.querySelector('[role="alert"]').textContent, /Try again/);
    assert.match(owner.querySelector('summary').textContent, /Unsaved change/);
    await act(async () => save.click());
    assert.deepEqual(calls[1], ['images', { ...appearance.defaultPageImages, 'for-businesses': {
      url: '/api/media/screenshot', alt: 'Office', placement: 'split',
      framing: {
        desktop: { ...appearance.defaultImageFrame('split'), mode: 'portrait', zoom: 125, y: 0 },
        mobile: { ...appearance.defaultImageFrame('split'), size: 85 },
      },
    } }]);
    assert.match(document.querySelector('[role="status"]').textContent, /saved for Business Owner landing page hero/);
    assert.match(owner.querySelector('summary').textContent, /Saved image/);
    assert.equal(save.disabled, true);
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
    Object.assign(globalThis, previous);
  }
});

test('side-by-side images keep original proportions by default and honor independent device frames', () => {
  const image = appearance.defaultPageImages.home;
  assert.equal(appearance.imageFrameFor(image, 'desktop').mode, 'original');
  assert.equal(appearance.imageFrameFor(image, 'mobile').mode, 'original');
  const desktop = { ...appearance.defaultImageFrame('split'), mode: 'landscape', y: 0 };
  const mobile = { ...appearance.defaultImageFrame('split'), mode: 'portrait', zoom: 125, y: 10 };
  const framed = { ...image, framing: { desktop, mobile } };
  assert.deepEqual(appearance.imageFrameFor(framed, 'desktop'), desktop);
  assert.deepEqual(appearance.imageFrameFor(framed, 'mobile'), mobile);
  assert.deepEqual(appearance.imageFrameFor({ ...framed, framing: { desktop } }, 'mobile'), desktop);
  const desktopOnly = { ...image, framing: { desktop } };
  assert.deepEqual(appearance.imageFrameFor(desktopOnly, 'desktop', 'home'), desktop);
  assert.deepEqual(appearance.imageFrameFor(desktopOnly, 'mobile', 'home'), appearance.defaultImageFrame('split'));
  assert.deepEqual(appearance.imageFrameFor(framed, 'mobile', 'home'), mobile);
  assert.deepEqual(appearance.imageFrameFor(desktopOnly, 'mobile', 'about'), desktop);
  assert.equal(appearance.pageImagesSchema.safeParse({ home: framed }).success, true);
  assert.equal(appearance.pageImagesSchema.safeParse({ home: { ...framed, framing: { mobile: { ...mobile, y: -1 } } } }).success, false);
});
