import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mergeContact, mergeHomepage, mergeNavigation, mergePage, validateSiteContent } from '../scripts/site-content-merge.mjs';

const content = JSON.parse(readFileSync(new URL('../content/site-content.json', import.meta.url)));
const home = JSON.parse(readFileSync(new URL('../src/data/homepage.json', import.meta.url)));

test('the repo content file is valid', () => {
  assert.deepEqual(validateSiteContent(content), []);
  assert.ok(validateSiteContent({ homepage: { demo: { ...content.homepage.demo, demoUrl: 'http://x.test' } } }).length);
  assert.ok(validateSiteContent({ homepage: { hero: { primaryHref: '//evil.test' } } }).length);
  assert.ok(validateSiteContent({ homepage: { useCases: { ...content.homepage.useCases, cards: [] } } }).length);
});

test('homepage sync merges listed fields, shows new sections in order and hides retired ones', () => {
  const stored = { ...structuredClone(home), sections: ['hero', 'audiences', 'faq', 'finalCta'], hero: { ...home.hero, title: 'Old', portraitCaption: 'Keep me' }, featured: { ...home.featured, slug: 'clinchdesk', category: 'Old' }, faq: { title: 'Old FAQ', items: [{ q: 'Old?', a: 'Old.' }] }, insights: { title: 'Keep this title' } };
  delete stored.demo;
  delete stored.useCases;
  const merged = mergeHomepage(stored, content.homepage);
  assert.equal(merged.hero.title, content.homepage.hero.title);
  assert.equal(merged.hero.portraitCaption, 'Keep me');
  assert.equal(merged.featured.slug, 'clinchdesk');
  assert.equal(merged.featured.category, content.homepage.featured.category);
  assert.deepEqual(merged.faq, content.homepage.faq);
  assert.deepEqual(merged.insights, stored.insights);
  assert.deepEqual(merged.demo, content.homepage.demo);
  assert.deepEqual(merged.useCases, content.homepage.useCases);
  assert.deepEqual(merged.sections, ['hero', 'demo', 'useCases', 'faq', 'finalCta']);
  assert.equal('hideSections' in merged, false);
  assert.deepEqual(mergeHomepage(merged, content.homepage).sections, merged.sections);
  const moved = mergeHomepage({ ...merged, sections: ['hero', 'faq', 'demo'] }, content.homepage);
  assert.deepEqual(moved.sections, ['hero', 'faq', 'demo', 'useCases']);
});

test('page sync replaces only the fields the file lists', () => {
  const stored = { title: 'Old', description: 'Old', bookingUrl: 'https://cal.example/30min', cards: [] };
  const merged = mergePage(stored, content.pages.book);
  assert.equal(merged.bookingUrl, stored.bookingUrl);
  assert.equal(merged.title, content.pages.book.title);
  assert.deepEqual(merged.cards, content.pages.book.cards);
  assert.ok(validateSiteContent({ pages: { terms: { title: 'x' } } }).length);
  assert.ok(validateSiteContent({ homepage: { hideSections: ['hero'] } }).length);
});

test('menu and contact sync add only what is missing and keep the rest', () => {
  const menu = [{ label: 'Services', href: '/services' }];
  assert.deepEqual(mergeNavigation(menu, content.navigation), [{ label: 'Docs Assistant', href: '/docs-assistant' }, ...menu]);
  assert.deepEqual(mergeNavigation(mergeNavigation(menu, content.navigation), content.navigation).length, 2);
  assert.deepEqual(mergeContact({ email: 'old@x.test', availability: 'Evenings' }, content.contact), { email: 'hello@ojomoefosa.com', availability: 'Evenings' });
});
