import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';

const require = createRequire(import.meta.url);
function load(file, mocks = {}) {
  const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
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
