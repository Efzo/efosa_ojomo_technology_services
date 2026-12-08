import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import ts from 'typescript';
const require = createRequire(import.meta.url);
function load(file, mocks = {}, globals = {}) {
  const js = ts.transpileModule(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const exports = {};
  new Function('require', 'exports', ...Object.keys(globals), js)((name) => name in mocks ? mocks[name] : name === '@/lib/admin-session-settings' ? { getAdminIdleTimeoutMinutes: async () => 60 } : require(name), exports, ...Object.values(globals));
  return exports;
}
const policy = load('src/lib/admin-session.ts');
const { ADMIN_IDLE_TIMEOUT_MS: hour, adminSessionExpired } = policy;
const { createAdminIdleTimer } = load('src/lib/admin-idle-timer.ts', { '@/lib/admin-session': policy });

function clock() {
  let time = 10_000, callback, due, shared = NaN, expirations = 0;
  const timer = createAdminIdleTimer({ lastActivity: time, now: () => time, readSharedActivity: () => shared, onExpire: () => expirations++, schedule: (fn, delay) => { callback = fn; due = time + delay; return 1; }, cancel: () => {} });
  return { timer, advance(ms, run = true) { time += ms; if (run && time >= due) callback(); }, share(at) { shared = at; }, now: () => time, expired: () => expirations };
}

test('exactly one idle hour expires once, and a late activity cannot revive the portal', () => {
  const c = clock(); c.advance(hour - 1); assert.equal(c.expired(), 0);
  c.advance(1); assert.equal(c.expired(), 1);
  assert.equal(c.timer.activity(), false); c.timer.check(); assert.equal(c.expired(), 1);
});

test('real activity extends the idle deadline beyond the original sign-in hour', () => {
  const c = clock(); c.advance(hour - 1_000); assert.equal(c.timer.activity(), true);
  c.advance(2_000); assert.equal(c.expired(), 0);
  c.advance(hour - 2_000); assert.equal(c.expired(), 1);
});

test('wake/focus checks expire suspended tabs before accepting new activity', () => {
  const c = clock(); c.advance(hour + 100, false);
  assert.equal(c.timer.activity(), false); assert.equal(c.expired(), 1);
});

test('activity in another tab extends the deadline, while future timestamps are ignored', () => {
  const c = clock(); c.advance(hour - 1_000); c.share(c.now());
  c.advance(2_000); assert.equal(c.expired(), 0);
  c.share(c.now() + hour * 10); c.advance(hour - 2_000); assert.equal(c.expired(), 1);
});

test('unmount cancels expiry and missing/invalid server activity is rejected', () => {
  const c = clock(); c.timer.stop(); c.advance(hour * 2); assert.equal(c.expired(), 0);
  for (const value of [undefined, NaN, Infinity, '100', hour * 10]) assert.equal(adminSessionExpired({ lastActivityAt: value }, 100), true);
});

const auth = load('src/lib/auth.ts', {
  '@/lib/admin-session': policy,
  'next-auth/providers/credentials': (options) => options,
  '@/lib/demo-password': {}, '@/lib/prisma': { prisma: {} },
}).authOptions;

test('server rejects expired sessions even after update requests and background reads', async () => {
  const originalNow = Date.now; const originalDemo = process.env.DEMO_MODE;
  let now = 100_000; Date.now = () => now; process.env.DEMO_MODE = 'true';
  try {
    const jwt = auth.callbacks.jwt;
    let token = await jwt({ token: { sub: 'owner' }, user: { role: 'OWNER' } });
    now += hour - 1;
    const unchanged = await jwt({ token: { ...token } });
    assert.equal(unchanged.lastActivityAt, 100_000, 'session polling is not activity');
    const recheck = await jwt({ token: { ...token }, trigger: 'update', session: { activity: false } });
    assert.equal(recheck.lastActivityAt, 100_000, 'verification retries do not count as activity');
    token = await jwt({ token, trigger: 'update', session: { activity: true, lastActivityAt: now + hour * 10 } });
    assert.equal(token.lastActivityAt, now, 'client timestamps are ignored');
    now += hour;
    assert.deepEqual(await jwt({ token, trigger: 'update' }), {}, 'expired sessions cannot renew');
    const session = await auth.callbacks.session({ session: { user: { email: 'owner@example.com' }, expires: 'future' }, token });
    assert.equal(session.user, undefined);
    const active = await auth.callbacks.session({ session: { user: { email: 'owner@example.com' }, expires: 'future' }, token: { sub: 'owner', role: 'OWNER', lastActivityAt: now } });
    assert.equal(active.user.role, 'OWNER'); assert.equal(active.idleExpiresAt, now + hour);
    assert.equal(auth.session.maxAge, 86400); assert.equal(auth.jwt.maxAge, 86400);
  } finally { Date.now = originalNow; if (originalDemo === undefined) delete process.env.DEMO_MODE; else process.env.DEMO_MODE = originalDemo; }
});

test('temporary account verification failures are recoverable and grant no server identity', async () => {
  const originalDemo = process.env.DEMO_MODE;
  process.env.DEMO_MODE = 'false';
  let unavailable = true;
  let account = { id: 'owner', role: 'OWNER' };
  const prisma = { user: { findUnique: async () => {
    if (unavailable) throw new Error('database unavailable');
    return account;
  } } };
  const options = load('src/lib/auth.ts', {
    '@/lib/admin-session': policy, 'next-auth/providers/credentials': (value) => value,
    '@/lib/demo-password': {}, '@/lib/prisma': { prisma },
  }).authOptions;
  const token = { email: 'owner@example.com', sub: 'owner', lastActivityAt: Date.now() };
  const session = () => options.callbacks.session({ session: { user: { email: token.email } }, token });
  const { proxy } = load('src/proxy.ts', {
    '@/lib/admin-session': policy, '@/lib/prisma': { prisma }, 'next-auth/jwt': { getToken: async () => token },
  });
  const request = { nextUrl: { pathname: '/admin/blog' }, url: 'https://example.com/admin/blog' };
  try {
    const retryable = await session();
    assert.equal(retryable.verificationUnavailable, true);
    assert.equal(retryable.user, undefined);
    assert.equal(retryable.idleExpiresAt, token.lastActivityAt + hour);
    assert.equal((await proxy(request)).status, 503);
    unavailable = false;
    assert.equal((await session()).user.id, 'owner');
    assert.equal((await proxy(request)).status, 200);
    account = null;
    const removed = await session();
    assert.equal(removed.user, undefined);
    assert.equal(removed.verificationUnavailable, undefined);
    assert.equal((await proxy(request)).status, 307);
  } finally {
    if (originalDemo === undefined) delete process.env.DEMO_MODE;
    else process.env.DEMO_MODE = originalDemo;
  }
});

test('reconnecting preserves an open editor and retries without simulating activity', async () => {
  const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.com/admin/blog' });
  const previous = { window: globalThis.window, document: globalThis.document, IS_REACT_ACT_ENVIRONMENT: globalThis.IS_REACT_ACT_ENVIRONMENT };
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const root = createRoot(document.querySelector('#root'));
  const deadline = Date.now() + hour;
  const verified = { user: { id: 'owner', role: 'OWNER' }, idleExpiresAt: deadline };
  let data = verified;
  let runRetry;
  const Boundary = load('src/components/admin/AdminSessionBoundary.tsx', {
    '@/lib/admin-session': policy,
    '@/lib/admin-idle-timer': { createAdminIdleTimer },
    'next-auth/react': {
      SessionProvider: ({ children }) => children,
      useSession: () => ({ data, status: 'authenticated', update: async (payload) => {
        assert.deepEqual(payload, { activity: false });
        data = verified;
        render();
        return data;
      } }),
      signOut: () => assert.fail('temporary verification failures must preserve the session'),
    },
  }, { setTimeout: (callback) => { runRetry = callback; return 1; }, clearTimeout: () => {} }).default;
  const render = () => root.render(createElement(Boundary, null, createElement('textarea')));
  try {
    await act(async () => render());
    const editor = document.querySelector('textarea');
    editor.value = 'Unsaved work';
    data = { idleExpiresAt: deadline, verificationUnavailable: true };
    await act(async () => render());
    assert.match(document.querySelector('[role="status"]').textContent, /Reconnecting/);
    assert.equal(editor.parentElement.hidden, true);
    await act(async () => runRetry());
    assert.equal(document.querySelector('textarea'), editor);
    assert.equal(editor.value, 'Unsaved work');
    assert.equal(editor.parentElement.hidden, false);
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
    Object.assign(globalThis, previous);
  }
});

test('expired JWTs cannot reach protected admin pages, while recovery remains public', async () => {
  const originalDemo = process.env.DEMO_MODE; process.env.DEMO_MODE = 'true';
  let token = { email: 'owner@example.com', lastActivityAt: Date.now() - hour };
  const { proxy } = load('src/proxy.ts', { '@/lib/admin-session': policy, '@/lib/prisma': { prisma: {} }, 'next-auth/jwt': { getToken: async () => token } });
  const request = (path) => ({ nextUrl: { pathname: path }, url: `https://example.com${path}` });
  try {
    const response = await proxy(request('/admin/blog'));
    assert.equal(response.status, 307); assert.match(response.headers.get('location'), /reason=idle/);
    token = { ...token, lastActivityAt: Date.now() };
    assert.equal((await proxy(request('/admin/blog'))).status, 200);
    assert.equal((await proxy(request('/admin/forgot-password'))).status, 200);
  } finally { if (originalDemo === undefined) delete process.env.DEMO_MODE; else process.env.DEMO_MODE = originalDemo; }
});
