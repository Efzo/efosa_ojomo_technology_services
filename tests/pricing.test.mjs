import { publicCacheMock } from "./helpers/public-cache.mjs";
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';
import { renderToStaticMarkup } from 'react-dom/server';
import { act, createElement } from 'react';
import { JSDOM } from 'jsdom';
const require = createRequire(import.meta.url);
function load(file, mocks = {}) {
  const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const exports = {};
  new Function('require', 'exports', js)((name) => name in mocks ? mocks[name] : name === '@/lib/public-cache' ? publicCacheMock(mocks) : require(name), exports);
  return exports;
}
const offers = JSON.parse(readFileSync(new URL('../src/data/offers.json', import.meta.url)));
const defaults = JSON.parse(readFileSync(new URL('../src/data/page-defaults.json', import.meta.url)));
const pricing = load('src/data/pricing.ts', { './offers.json': offers });

test('business model offers include project delivery and monthly care without unvalidated paid fees', () => {
  assert.equal(pricing.pricingPlansSchema.safeParse(offers).success, true);
  assert.equal(offers.length, 9);
  assert.ok(offers.some((offer) => offer.id === 'website-care' && offer.type === 'retainer'));
  assert.ok(offers.some((offer) => offer.id === 'support-systems-setup' && offer.serviceSlug === 'customer-support-systems'));
  assert.ok(offers.slice(1).every((offer) => !offer.showPrice && !offer.price));
  for (const plan of offers) {
    assert.ok(plan.audience && plan.problem && plan.engagementModel && plan.features.length);
    assert.equal(pricing.pricingCtaHref(plan), plan.ctaDestination === 'book' ? '/book' : `/contact?offer=${plan.id}`);
  }
});

test('pricing validation rejects duplicate anchors, unsafe IDs, missing visible prices, and external destinations', () => {
  for (const input of [[offers[0], offers[0]], [{ ...offers[0], id: '../unsafe' }], [{ ...offers[0], price: '' }], [{ ...offers[0], ctaDestination: 'https://example.com' }]]) {
    assert.equal(pricing.pricingPlansSchema.safeParse(input).success, false);
  }
  const legacy = { ...offers[1] };
  for (const key of ["audience", "problem", "engagementModel", "ctaDestination"]) delete legacy[key];
  const parsed = pricing.pricingPlansSchema.parse([legacy]);
  assert.equal(parsed[0].ctaDestination, 'contact');
  assert.equal(parsed[0].audience, '');
});

test('public cards and structured data respect publication and price visibility', async () => {
  const visible = { ...offers[1], price: 'Starting at $2,500', showPrice: false, name: 'Public </script><script> marker' };
  const published = [offers[8], offers[2], visible];
  const page = load('src/app/engagements/page.tsx', {
    'next/link': ({ href, children, ...props }) => createElement('a', { ...props, href }, children),
    '@/components/ManagedPageCTA': () => null,
    '@/components/admin/PagePreviewBanner': () => null,
    '@/components/RevealEngagement': () => null,
    '@/lib/managed-pages': { getManagedPageContent: async () => defaults.engagements },
    '@/lib/site-settings': { getPricingPlans: async () => [...published, { ...offers[3], isPublished: false }] },
    '@/data/pricing': pricing,
  });
  const html = renderToStaticMarkup(await page.default());
  assert.ok(!html.includes('$2,500'));
  assert.ok(!html.includes(`id="${offers[3].id}"`));
  assert.deepEqual([...html.matchAll(/<details id="([^"]+)" data-engagement-offer/g)].map((match) => match[1]), published.map((offer) => offer.id));
  assert.ok(html.includes('href="/contact?offer=business-website"'));
  assert.match(html, /<details id="business-website" data-engagement-offer="true"/);
  assert.ok(html.includes('Statement of Work'));
  const json = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1];
  assert.ok(!json.includes('</script>'));
  const data = JSON.parse(json);
  assert.deepEqual(data.itemListElement.map(({ item }) => item.name), published.map((offer) => offer.name));
  assert.equal(data.itemListElement.at(-1).item.offers, undefined);
});

test('CMS changes persist all fields, refresh public consumers, and enforce roles', async () => {
  const original = { ...process.env };
  Object.assign(process.env, { DEMO_MODE: 'true', DATABASE_URL: '' });
  let role = 'OWNER'; const revalidated = []; let stored; let databaseValue;
  const prisma = {
    user: { findUnique: async () => ({ role }) },
    siteSetting: { upsert: async ({ update }) => { databaseValue = update.value; } },
    auditEvent: { create: async () => ({}) },
    $transaction: (callback) => callback(prisma),
  };
  const cms = load('src/app/actions/cms.ts', {
    'next-auth': { getServerSession: async () => ({ user: { role, email: 'owner@example.com' } }) },
    '@/lib/password-reset': {}, '@/lib/auth': {}, '@/lib/prisma': { prisma }, '@/lib/demo-password': {},
    '@/lib/site-settings': { setDemoSiteSetting: (key, value) => { stored = { key, value: JSON.parse(value) }; } },
    '@/lib/rich-text': {}, 'next/cache': { revalidatePath: (path) => revalidated.push(path) },
    '@/lib/home-content': { homeSchema: require('zod').z.object({}) }, '@/lib/blog-options': load('src/lib/blog-options.ts'), '@/lib/case-details': {}, '@/lib/testimonials': { hasTemplateText: () => false },
    '@/lib/page-content-schema': {}, '@/data/consulting.json': {}, '@/data/services': serviceData, '@/data/pricing': pricing,
  });
  try {
    assert.equal((await cms.updatePricingPlans(offers)).success, true);
    assert.equal(stored.key, pricing.pricingCatalogKey);
    assert.deepEqual(stored.value, pricing.pricingPlansSchema.parse(offers));
    for (const path of ['/engagements', '/', '/contact']) assert.ok(revalidated.includes(path));
    const before = stored;
    assert.equal((await cms.updatePricingPlans([offers[0], offers[0]])).success, false);
    assert.equal(stored, before);
    Object.assign(process.env, { DEMO_MODE: 'false', DATABASE_URL: 'postgresql://test' });
    const reordered = [offers[8], offers[2], offers[0]];
    assert.equal((await cms.updatePricingPlans(reordered)).success, true);
    assert.deepEqual(databaseValue, pricing.pricingPlansSchema.parse(reordered));
    assert.equal((await cms.updatePricingPlans([])).success, true);
    assert.deepEqual(databaseValue, []);
    role = 'VIEWER';
    await assert.rejects(cms.updatePricingPlans(offers), /Unauthorized/);
  } finally { process.env = original; }
});

test('saved CMS offers and navigation are read without replacing custom content', async () => {
  const original = { ...process.env };
  Object.assign(process.env, { DEMO_MODE: 'true', DATABASE_URL: '' });
  try {
    const settings = load('src/lib/site-settings.ts', { '@/lib/prisma': { prisma: {} }, '@/data/pricing': pricing });
    const custom = [{ ...offers[2], price: 'Starting at $4,000 per engagement', showPrice: false, isPublished: false }];
    settings.setDemoSiteSetting(pricing.pricingCatalogKey, JSON.stringify(custom));
    assert.deepEqual(await settings.getPricingPlans(), pricing.pricingPlansSchema.parse(custom));
    settings.setDemoSiteSetting(pricing.pricingCatalogKey, '[]');
    assert.deepEqual(await settings.getPricingPlans(), []);
    settings.setDemoSiteSetting('navigation.items', JSON.stringify([{ label: 'My custom page', href: '/about' }, { label: 'Old pricing', href: '/pricing' }, { label: 'Engagements', href: '/engagements' }]));
    assert.deepEqual(await settings.getNavigationItems(), [{ label: 'Docs Assistant', href: '/docs-assistant' }, { label: 'My custom page', href: '/about' }, { label: 'Engagements & Pricing', href: '/engagements' }]);
  } finally { process.env = original; }
});

test('legacy pricing is retained and saved unified offers override the business model defaults', async () => {
  const original = { ...process.env };
  Object.assign(process.env, { DEMO_MODE: 'true', DATABASE_URL: '' });
  try {
    const settings = load('src/lib/site-settings.ts', { '@/lib/prisma': { prisma: {} }, '@/data/pricing': pricing });
    settings.setDemoSiteSetting('pricing.plans', JSON.stringify([{ ...offers[1], name: 'Old assessment', price: '', showPrice: false }]));
    const current = await settings.getPricingPlans();
    assert.deepEqual(current.map((offer) => offer.name), offers.map((offer) => offer.name));
    assert.ok(current.slice(1).every((offer) => !offer.showPrice));
    settings.setDemoSiteSetting(pricing.pricingCatalogKey, JSON.stringify([{ ...offers[1], name: 'My edited sprint', price: 'Starting at $4,000', isPublished: false }]));
    assert.equal((await settings.getPricingPlans())[0].name, 'My edited sprint');
    assert.equal((await settings.getPricingPlans())[0].isPublished, false);
  } finally { process.env = original; }
});

const consulting = JSON.parse(readFileSync(new URL('../src/data/consulting.json', import.meta.url)));
const serviceData = load('src/data/services.ts', { './consulting.json': consulting });

test('offer editor adds an open draft, keeps card state with its offer, and saves display order and deletions', async () => {
  const dom = new JSDOM('<div id="root"></div>');
  const previous = { window: globalThis.window, document: globalThis.document, confirm: globalThis.confirm, IS_REACT_ACT_ENVIRONMENT: globalThis.IS_REACT_ACT_ENVIRONMENT };
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, confirm: () => true, IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot } = require('react-dom/client');
  const saved = [];
  const editor = load('src/components/admin/PricingEditor.tsx', {
    'next/link': ({ href, children, ...props }) => createElement('a', { ...props, href }, children),
    '@/app/actions/cms': {
      updatePricingPlans: async (plans) => {
        saved.push(plans);
        return { success: saved.length > 1, message: saved.length > 1 ? 'Saved' : 'Try again' };
      },
    },
    '@/data/services': serviceData, '@/data/pricing': pricing,
  });
  const root = createRoot(document.querySelector('#root'));
  const click = async (label) => {
    const button = [...document.querySelectorAll('button')].find((item) => (item.getAttribute('aria-label') || item.textContent) === label);
    assert.ok(button, label);
    await act(async () => button.click());
  };
  const type = async (input, value) => {
    await act(async () => {
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set.call(input, value);
      input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    });
  };
  const cards = () => [...document.querySelectorAll('article details')];
  try {
    const initial = [...offers, ...offers.slice(0, 3).map((plan) => ({ ...plan, id: `extra-${plan.id}`, name: `Extra ${plan.name}` }))];
    await act(async () => root.render(createElement(editor.default, { plans: initial })));
    assert.ok(cards().every((card) => !card.open));
    const [first, second] = cards();
    await act(async () => second.querySelector('summary').click());
    await click(`Move ${offers[1].name} up`);
    assert.equal(cards()[0], second);
    assert.equal(second.open, true);
    assert.equal(first.open, false);
    await click('Add offer');
    assert.equal(cards().length, 13);
    const draft = cards().at(-1);
    assert.equal(draft.open, true);
    assert.equal(document.activeElement, draft.querySelector('input'));
    await click('Save offers');
    assert.equal(saved.length, 0);
    assert.match(document.querySelector('[role="status"]').textContent, /Offer 13.*Name/);
    await type(draft.querySelector('input'), 'New test engagement');
    await type(draft.querySelector('textarea'), 'A complete description for the new offer.');
    await click(`Delete ${offers[0].name}`);
    await click('Save offers');
    assert.match(document.querySelector('[role="status"]').textContent, /Try again/);
    assert.equal(cards().at(-1), draft);
    await click('Save offers');
    assert.deepEqual(saved[1].map((plan) => plan.id).slice(0, -1), [offers[1].id, ...initial.slice(2).map((plan) => plan.id)]);
    assert.equal(saved[1].at(-1).isPublished, false);
    assert.equal(saved[1].at(-1).name, 'New test engagement');
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
    Object.assign(globalThis, previous);
  }
});
test('legacy services are omitted from listings, while legacy links resolve to published current capabilities', async () => {
  const original = { ...process.env };
  Object.assign(process.env, { DEMO_MODE: 'false', DATABASE_URL: 'postgresql://test' });
  const rows = [
    { slug: "introductory-discovery-call", title: "Discovery call", isPublished: true },
    ...serviceData.services.map((service) => ({ ...service, isPublished: true })),
    ...Object.keys(serviceData.serviceAliases).map((slug) => ({ slug, title: 'Legacy duplicate', isPublished: true })),
  ];
  const services = load('src/lib/services.ts', { '@/data/services': serviceData, '@/lib/prisma': { prisma: { service: { findMany: async () => rows } } } });
  try {
    assert.equal((await services.getManagedServices()).length, 5);
    for (const [legacy, current] of Object.entries(serviceData.serviceAliases)) assert.equal((await services.getManagedService(legacy)).slug, current);
    rows.find((row) => row.slug === 'technical-product-management').isPublished = false;
    assert.equal(await services.getManagedService('fractional-tpm'), undefined);
    assert.equal((await services.getManagedServices()).length, 4);
  } finally { process.env = original; }
});

test('contact choices match published pricing offers, preselect requested offers, and support legacy service links', async () => {
  let props; let current = offers;
  const contact = load('src/app/contact/page.tsx', {
    '@/lib/managed-pages': { getManagedPageContent: async () => defaults.contact },
    '@/components/admin/PagePreviewBanner': () => null,
    '@/components/ContactForm': (value) => { props = value; return null; },
    '@/data/services': serviceData,
    '@/lib/site-settings': { getContactDetails: async () => ({}), getContactBudgetOptions: async () => [], getPricingPlans: async () => current },
  });
  renderToStaticMarkup(await contact.default({ searchParams: Promise.resolve({ offer: 'custom-software-engineering' }) }));
  assert.deepEqual(props.services, offers.map(({ id, name }) => ({ slug: id, title: name })));
  assert.equal(props.initialService, 'custom-software-engineering');
  assert.equal(props.offer, 'Custom Software Engineering');
  renderToStaticMarkup(await contact.default({ searchParams: Promise.resolve({ service: 'ai-strategy' }) }));
  assert.equal(props.initialService, 'business-automation');
  current = offers.map((offer) => ({ ...offer, isPublished: false }));
  renderToStaticMarkup(await contact.default({ searchParams: Promise.resolve({ offer: 'custom-software-engineering' }) }));
  assert.equal(props.initialService, undefined);
  assert.deepEqual(props.services, [{ slug: 'general-inquiry', title: 'General inquiry' }]);
});

test('service creation explicitly publishes or saves a draft, and publication updates the public list and detail', async () => {
  const original = { ...process.env };
  Object.assign(process.env, { DEMO_MODE: 'false', DATABASE_URL: 'postgresql://test' });
  const rows = []; const refreshed = []; const expired = []; let role = 'OWNER';
  const prisma = {
    user: { findUnique: async () => ({ role }) },
    service: {
      create: async ({ data }) => {
        const row = { id: `service-${rows.length}`, metaTitle: null, metaDescription: null, ...data };
        rows.push(row); return row;
      },
      update: async ({ where, data }) => { const row = rows.find((item) => item.id === where.id); Object.assign(row, data); return row; },
      findMany: async () => rows,
    },
    auditEvent: { create: async () => ({}) },
    $transaction: (callback) => callback(prisma),
  };
  const cms = load('src/app/actions/cms.ts', {
    'next-auth': { getServerSession: async () => ({ user: { email: 'owner@example.com', role } }) },
    '@/lib/password-reset': {}, '@/lib/auth': {}, '@/lib/prisma': { prisma }, '@/lib/demo-password': {},
    '@/lib/site-settings': {}, '@/lib/rich-text': {}, 'next/cache': { revalidatePath: (path) => refreshed.push(path), revalidateTag: (...args) => expired.push(args) },
    '@/lib/public-cache': { PUBLIC_CONTENT_TAG: 'published-content-v1' },
    '@/lib/home-content': { homeSchema: require('zod').z.object({}) }, '@/lib/blog-options': load('src/lib/blog-options.ts'), '@/lib/case-details': {}, '@/lib/testimonials': { hasTemplateText: () => false },
    '@/lib/page-content-schema': {}, '@/data/consulting.json': consulting, '@/data/services': serviceData, '@/data/pricing': pricing,
  });
  const api = load('src/app/api/admin/services/route.ts', { '@/app/actions/cms': cms });
  const send = async (operation, service, origin = 'https://example.com') => api.POST(new Request('https://example.com/api/admin/services', {
    method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify({ operation, service }),
  }));
  const services = load('src/lib/services.ts', { '@/data/services': serviceData, '@/lib/prisma': { prisma } });
  const input = {
    slug: 'new-consulting-capability', title: 'New Consulting Capability', shortDescription: 'A new custom consulting capability.',
    fullDescription: 'Detailed description of a new consulting capability.', targetAudience: 'Business leaders', ctaText: 'Book a call', price: '',
    problemsSolved: ['Inquiries are untracked'], deliverables: ['Support platform setup'], engagementProcess: ['Discover', 'Implement', 'Review'],
    metaTitle: 'New capability | Services', metaDescription: 'Explore this consulting capability.',
  };
  try {
    const draft = await cms.createService(input);
    assert.equal(draft.success, true);
    assert.equal(draft.service.isPublished, false);
    assert.deepEqual(draft.service.deliverables, ['Support platform setup']);
    assert.deepEqual(draft.service.engagementProcess, ['Discover', 'Implement', 'Review']);
    assert.equal(draft.service.metaTitle, input.metaTitle);
    assert.equal(draft.service.metaDescription, input.metaDescription);
    assert.match(draft.message, /draft/);
    assert.deepEqual(await services.getManagedServices(), []);
    assert.equal(await services.getManagedService(input.slug), undefined);
    assert.equal((await send('create', input, 'https://another.example.com')).status, 403);
    const live = await (await send('create', { ...input, slug: 'another-new-service', isPublished: true })).json();
    assert.equal(live.service.isPublished, true);
    assert.match(live.message, /published/);
    assert.deepEqual((await services.getManagedServices()).map((row) => row.slug), ['another-new-service']);
    assert.equal((await services.getManagedService('another-new-service')).id, live.id);
    assert.equal((await services.getManagedService('another-new-service')).metaDescription, input.metaDescription);
    assert.equal((await cms.updateService({ ...draft.service, isPublished: true })).success, true);
    assert.equal((await services.getManagedServices()).length, 2);
    assert.equal((await cms.updateService({ ...live.service, isPublished: false })).success, true);
    assert.equal(await services.getManagedService('another-new-service'), undefined);
    for (const path of ['/services', '/services/new-consulting-capability', '/services/another-new-service', '/', '/sitemap.xml', '/admin/services']) assert.ok(refreshed.includes(path), path);
    assert.ok(expired.some(([tag, options]) => tag === 'published-content-v1' && options.expire === 0));
    const count = rows.length;
    assert.equal((await cms.createService({ ...input, slug: 'ai-strategy', isPublished: true })).success, false);
    role = 'VIEWER';
    await assert.rejects(cms.createService({ ...input, isPublished: true }), /Unauthorized/);
    assert.equal((await send('create', { ...input, isPublished: true })).status, 403);
    assert.equal(rows.length, count);
  } finally { process.env = original; }
});

test('an empty connected service catalog still offers the admin creation form', async () => {
  const original = { ...process.env };
  Object.assign(process.env, { DEMO_MODE: 'false', DATABASE_URL: 'postgresql://test' });
  try {
    const page = load('src/app/admin/services/page.tsx', {
      '@/components/admin/AdminModule': { AdminModule: ({ children }) => children },
      '@/components/admin/ServiceEditor': ({ services }) => createElement('p', null, `Creation form available: ${services.length} records`),
      '@/data/services': serviceData,
      '@/lib/prisma': { prisma: { service: { findMany: async () => [] } } },
    });
    assert.match(renderToStaticMarkup(await page.default()), /Creation form available: 0 records/);
  } finally { process.env = original; }
});
