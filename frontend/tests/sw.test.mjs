import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const handlers = {};
let online = true;
const self = {
  location: { origin: 'https://archive.example' },
  addEventListener(type, handler) { handlers[type] = handler; },
};
runInNewContext(readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), {
  self, URL, Response,
  fetch: async () => {
    if (!online) throw new TypeError('Network unavailable');
    return new Response('Live page');
  },
});

function dispatch(url, mode = 'navigate') {
  let response;
  handlers.fetch({ request: { url, mode }, respondWith(value) { response = value; } });
  return response;
}

test('offline navigation shows a fallback without intercepting backend requests', async () => {
  assert.equal(await (await dispatch('https://archive.example/video/1')).text(), 'Live page');
  online = false;
  const offline = await dispatch('https://archive.example/video/1');
  assert.equal(offline.status, 503);
  assert.match(await offline.text(), /You're offline/);
  assert.equal(dispatch('https://archive.example/api/user/login/'), undefined);
  assert.equal(dispatch('https://archive.example/media/stream/a.mp4'), undefined);
  assert.equal(dispatch('https://archive.example/admin/'), undefined);
  assert.equal(dispatch('https://archive.example/assets/app.js', 'cors'), undefined);
  assert.equal(dispatch('https://other.example/'), undefined);
});
