import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';
const require = createRequire(import.meta.url);

const transpile = (path) => ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
function load(path, resolve) {
  const exports = {};
  new Function('require', 'exports', transpile(path))(resolve, exports);
  return exports;
}
// The real upload helpers, so content-type and response handling are exercised as shipped.
const uploadLib = load('../src/lib/blog-image-upload.ts', require);

// Drive the component's event handlers with isolated hook state. Blob storage and the session are stubbed; no network.
function uploader(props, { blobUpload, userId = 'user-1' } = {}) {
  const state = []; let cursor = 0;
  const react = { ...require('react'), useState: (initial) => { const index = cursor++; if (!(index in state)) state[index] = initial; return [state[index], (next) => { state[index] = typeof next === 'function' ? next(state[index]) : next; }]; }, useRef: () => ({ current: null }) };
  const modules = {
    react,
    'next-auth/react': { getSession: async () => (userId ? { user: { id: userId } } : null) },
    '@vercel/blob/client': { upload: blobUpload ?? (async (pathname) => ({ pathname })) },
    '@/lib/blog-image-upload': uploadLib,
  };
  const component = load('../src/components/admin/CaseImageUpload.tsx', (name) => modules[name] ?? require(name));
  return () => {
    cursor = 0;
    const nodes = [];
    const visit = (node) => { if (!node?.props) return; nodes.push(node); for (const child of [node.props.children].flat(Infinity)) visit(child); };
    visit(component.default(props));
    return { file: nodes.find((node) => node.props.type === 'file'), description: nodes.find((node) => node.type === 'input' && node.props.maxLength === 300), button: nodes.find((node) => node.type === 'button'), status: nodes.find((node) => node.props.role === 'status') };
  };
}
const png = (name = 'screenshot.png', size = 16) => new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, ...new Array(Math.max(0, size - 8)).fill(0)])], name, { type: 'image/png' });

test('choosing an image uploads it directly to storage and attaches it without a description', async () => {
  const originalFetch = globalThis.fetch;
  const busy = []; let attached; let uploadedPath;
  globalThis.fetch = async (url, request) => {
    assert.equal(url, '/api/admin/media/image-upload/complete');
    const body = JSON.parse(request.body);
    assert.equal(body.pathname, uploadedPath);
    assert.equal(body.alt, 'Case study screenshot');
    return new Response(JSON.stringify({ asset: { id: 'shot-1' } }), { status: 200 });
  };
  const render = uploader({ onUpload: (...values) => { attached = values; }, onBusyChange: (value) => busy.push(value) }, {
    blobUpload: async (pathname, file, options) => {
      uploadedPath = pathname;
      assert.match(pathname, /^media\/blog\/user-1\/[a-f0-9-]{36}\/screenshot\.png$/);
      assert.equal(options.access, 'private');
      assert.equal(options.handleUploadUrl, '/api/admin/media/image-upload');
      return { pathname };
    },
  });
  try {
    assert.equal(render().file.props.disabled, false);
    await render().file.props.onChange({ target: { files: [png()] } });
    assert.deepEqual(attached, ['/api/media/shot-1', 'Case study screenshot']);
    assert.deepEqual(busy, [true, false]);
    assert.match(render().status.props.children, /Click Save/);
    assert.equal(render().button, undefined);
  } finally { globalThis.fetch = originalFetch; }
});

test('a typed description is used for the uploaded image', async () => {
  const originalFetch = globalThis.fetch;
  let attached;
  globalThis.fetch = async () => new Response(JSON.stringify({ asset: { id: 'portrait' } }), { status: 200 });
  const render = uploader({ context: 'page', initialAlt: 'A useful portrait description', onUpload: (...values) => { attached = values; } });
  try {
    await render().file.props.onChange({ target: { files: [png('portrait.png')] } });
    assert.deepEqual(attached, ['/api/media/portrait', 'A useful portrait description']);
    assert.match(render().status.props.children, /Save & Publish/);
  } finally { globalThis.fetch = originalFetch; }
});

test('unsupported, oversized, and failed uploads report an error without attaching an image', async () => {
  const originalFetch = globalThis.fetch;
  let attached = false;
  const render = uploader({ initialAlt: 'Screenshot description', onUpload: () => { attached = true; } });
  try {
    await render().file.props.onChange({ target: { files: [new File(['pdf'], 'private.pdf', { type: 'application/pdf' })], value: 'private.pdf' } });
    assert.match(render().status.props.children, /PNG, JPEG/);

    const big = { name: 'huge.png', type: 'image/png', size: 11 * 1024 * 1024 };
    const target = { files: [big], value: 'huge.png' };
    await render().file.props.onChange({ target });
    assert.match(render().status.props.children, /up to 10 MB/);
    assert.equal(target.value, '');

    globalThis.fetch = async () => new Response(JSON.stringify({ message: 'Sign in again before attaching the image.' }), { status: 401 });
    await render().file.props.onChange({ target: { files: [png('photo.png')] } });
    assert.equal(render().status.props.children, 'Sign in again before attaching the image.');
    assert.equal(render().button.props.children, 'Retry upload');
    assert.equal(attached, false);
  } finally { globalThis.fetch = originalFetch; }
});
