import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mergeContact, mergeHomepage, mergeNavigation, validateSiteContent } from '../scripts/site-content-merge.mjs';

const content = JSON.parse(readFileSync(new URL('../content/site-content.json', import.meta.url)));
const home = JSON.parse(readFileSync(new URL('../src/data/homepage.json', import.meta.url)));

test('the repo content file is valid', () => {
  assert.deepEqual(validateSiteContent(content), []);
  assert.ok(validateSiteContent({ homepage: { demo: { ...content.homepage.demo, demoUrl: 'http://x.test' } } }).length);
  assert.ok(validateSiteContent({ homepage: { hero: { primaryHref: '//evil.test' } } }).length);
  assert.ok(validateSiteContent({ homepage: { useCases: { ...content.homepage.useCases, cards: [] } } }).length);
});

test('homepage sync changes only the listed fields and shows new sections once, in order', () => {
  const stored = { ...structuredClone(home), sections: ['hero', 'faq', 'finalCta'], hero: { ...home.hero, title: 'Old', eyebrow: 'Keep me' } };
  delete stored.demo;
  const merged = mergeHomepage(stored, content.homepage);
  assert.equal(merged.hero.title, content.homepage.hero.title);
  assert.equal(merged.hero.eyebrow, 'Keep me');
  assert.deepEqual(merged.faq, stored.faq);
  assert.deepEqual(merged.demo, content.homepage.demo);
  assert.deepEqual(merged.useCases, content.homepage.useCases);
  assert.deepEqual(merged.sections, ['hero', 'demo', 'useCases', 'faq', 'finalCta']);
  assert.deepEqual(mergeHomepage(merged, content.homepage).sections, merged.sections);
  const moved = mergeHomepage({ ...merged, sections: ['hero', 'faq', 'demo'] }, content.homepage);
  assert.deepEqual(moved.sections, ['hero', 'faq', 'demo', 'useCases']);
});

test('menu and contact sync add only what is missing and keep the rest', () => {
  const menu = [{ label: 'Services', href: '/services' }];
  assert.deepEqual(mergeNavigation(menu, content.navigation), [{ label: 'Docs Assistant', href: '/docs-assistant' }, ...menu]);
  assert.deepEqual(mergeNavigation(mergeNavigation(menu, content.navigation), content.navigation).length, 2);
  assert.deepEqual(mergeContact({ email: 'old@x.test', availability: 'Evenings' }, content.contact), { email: 'hello@ojomoefosa.com', availability: 'Evenings' });
});
