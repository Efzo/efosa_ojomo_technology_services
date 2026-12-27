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
  new Function('require', 'exports', js)((name) => name in mocks ? mocks[name] : require(name), exports);
  return exports;
}

const portfolio = load('src/lib/portfolio.ts');
const caseDetails = load('src/lib/case-details.ts');
const schema = load('src/lib/portfolio-schema.ts', { '@/lib/portfolio': portfolio, '@/lib/case-details': caseDetails });
const project = { ...portfolio.portfolioDefaults[0] };

test('starter projects are Citewise and Forma with live demos, and they validate', () => {
  assert.deepEqual(portfolio.portfolioDefaults.map((item) => item.title), ['Citewise', 'Forma']);
  assert.deepEqual(portfolio.portfolioDefaults.map((item) => item.demoUrl), ['https://citewise-mu.vercel.app/', 'https://forma-ai-agent.vercel.app/']);
  assert.equal(schema.portfolioProjectsSchema.safeParse(portfolio.portfolioDefaults).success, true);
});

const study = (slug, title) => ({ slug, title, category: 'Case Study', summary: `${title} summary.`, images: [`/api/media/${slug}`], stack: ['Next.js'] });

test('the Portfolio list shows visible projects in order, then unlinked case studies', () => {
  const projects = [
    { ...project, id: 'b', title: 'Beta', order: 2, caseStudySlug: 'beta' },
    { ...project, id: 'a', title: 'Alpha', order: 1, caseStudySlug: '' },
    { ...project, id: 'hidden', isPublished: false, order: 0, caseStudySlug: 'gamma' },
    { ...project, id: 'nothing', demoUrl: '', caseStudySlug: '', order: 0 },
  ];
  const work = portfolio.buildPortfolioWork(projects, [study('beta', 'Beta'), study('clinchdesk', 'ClinchDesk'), study('gamma', 'Gamma')]);
  assert.deepEqual(work.map((item) => item.key), ['a', 'b', 'case-study-clinchdesk', 'case-study-gamma']);
  assert.equal(work[1].caseStudySlug, 'beta');
  const clinchdesk = work[2];
  assert.equal(clinchdesk.demoUrl, '', 'a case study without a project has no demo button');
  assert.equal(clinchdesk.caseStudySlug, 'clinchdesk');
  assert.equal(clinchdesk.imageUrl, '/api/media/clinchdesk');
  assert.deepEqual(projects.map((item) => item.id), ['b', 'a', 'hidden', 'nothing'], 'the input list is not reordered');
});

test('case study links are dropped when the case study is not published', () => {
  const work = portfolio.buildPortfolioWork([
    { ...project, id: 'demo', caseStudySlug: 'draft' },
    { ...project, id: 'study-only', demoUrl: '', caseStudySlug: 'draft' },
  ], []);
  assert.deepEqual(work.map((item) => [item.key, item.caseStudySlug]), [['demo', '']]);
});

test('tags are trimmed, de-duplicated, and blanks dropped', () => {
  assert.deepEqual(portfolio.parsePortfolioTags(' Next.js, RAG,, rag ,  OpenAI   API '), ['Next.js', 'RAG', 'OpenAI API']);
  assert.deepEqual(portfolio.parsePortfolioTags(''), []);
});

test('demo and source links must be complete HTTPS addresses without credentials', () => {
  for (const url of ['https://citewise-mu.vercel.app/', 'https://github.com/efzo/project']) assert.equal(portfolio.isPortfolioHttpsUrl(url), true, url);
  for (const url of ['http://example.com', 'javascript:alert(1)', 'example.com', 'https://user:pass@example.com', '']) assert.equal(portfolio.isPortfolioHttpsUrl(url), false, url);
  assert.equal(schema.portfolioProjectSchema.safeParse({ ...project, demoUrl: 'javascript:alert(1)' }).success, false);
  assert.equal(schema.portfolioProjectSchema.safeParse({ ...project, repoUrl: 'http://github.com/x' }).success, false);
  assert.equal(schema.portfolioProjectSchema.safeParse({ ...project, repoUrl: '' }).success, true);
});

test('a project needs a live demo or a linked case study', () => {
  assert.equal(schema.portfolioProjectSchema.safeParse({ ...project, demoUrl: '', caseStudySlug: '' }).success, false);
  assert.equal(schema.portfolioProjectSchema.safeParse({ ...project, demoUrl: '', caseStudySlug: 'clinchdesk' }).success, true);
});

test('a screenshot needs alt text, and accepts managed images or HTTPS URLs only', () => {
  assert.equal(schema.portfolioProjectSchema.safeParse({ ...project, imageUrl: '/api/media/abc123', imageAlt: '' }).success, false);
  assert.equal(schema.portfolioProjectSchema.safeParse({ ...project, imageUrl: '/api/media/abc123', imageAlt: 'Citewise answer with sources' }).success, true);
  assert.equal(schema.portfolioProjectSchema.safeParse({ ...project, imageUrl: 'http://example.com/a.png', imageAlt: 'Screenshot' }).success, false);
});

test('duplicate project IDs are rejected', () => {
  assert.equal(schema.portfolioProjectsSchema.safeParse([project, { ...project }]).success, false);
});

test('the portfolio page copy has defaults that validate', () => {
  const defaults = JSON.parse(readFileSync(new URL('../src/data/page-defaults.json', import.meta.url)));
  const pages = load('src/lib/page-content-schema.ts', { '@/data/page-defaults.json': defaults });
  const content = pages.getPageDefaults('portfolio');
  assert.equal(content.demoCta, 'Open live demo');
  assert.equal(content.caseStudyCta, 'Read case study');
  assert.equal(pages.pagePath('portfolio'), '/portfolio');
  assert.ok(pages.managedPageNames.portfolio);
});

test('a managed screenshot is public only while a visible saved project uses it', async () => {
  const records = new Map();
  let reads = 0;
  const route = load('src/app/api/media/[id]/route.ts', {
    '@/lib/site-appearance': load('src/lib/site-appearance.ts'),
    '@vercel/blob': { get: async () => { reads++; return { statusCode: 200, stream: new ReadableStream({ start(controller) { controller.close(); } }) }; } },
    '@/lib/prisma': { prisma: {
      caseStudy: { findFirst: async () => null }, blogPost: { findFirst: async () => null }, page: { findFirst: async () => null },
      siteSetting: { findUnique: async ({ where }) => records.get(where.key) },
      mediaAsset: { findUnique: async () => ({ mimeType: 'image/png', url: 'https://store.private.blob.vercel-storage.com/shot.png', storageKey: 'shot' }) },
    } },
  });
  const request = () => route.GET(new Request('https://portfolio.test/api/media/shot'), { params: Promise.resolve({ id: 'shot' }) });
  assert.equal((await request()).status, 404);
  records.set(portfolio.portfolioSettingKey, { value: [{ ...project, imageUrl: '/api/media/shot', imageAlt: 'Shot', isPublished: false }] });
  assert.equal((await request()).status, 404, 'a hidden project does not make its image public');
  records.set(portfolio.portfolioSettingKey, { value: [{ ...project, imageUrl: '/api/media/shot', imageAlt: 'Shot', isPublished: true }] });
  assert.equal((await request()).status, 200);
  assert.equal(reads, 1);
});
