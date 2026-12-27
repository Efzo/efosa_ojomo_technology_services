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

test('only visible projects with a demo URL are public, in display order', () => {
  const items = [
    { ...project, id: 'b', title: 'Beta', order: 2 },
    { ...project, id: 'a', title: 'Alpha', order: 1 },
    { ...project, id: 'hidden', isPublished: false, order: 0 },
    { ...project, id: 'no-demo', demoUrl: '  ', order: 0 },
  ];
  assert.deepEqual(portfolio.publicPortfolioProjects(items).map((item) => item.id), ['a', 'b']);
  assert.deepEqual(items.map((item) => item.id), ['b', 'a', 'hidden', 'no-demo'], 'the input list is not reordered');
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
  assert.equal(pages.pagePath('portfolio'), '/portfolio');
  assert.ok(pages.managedPageNames.portfolio);
});
