import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { readMode, saveForOffline } from '../site/device.js';

const SITE = new URL('../site/', import.meta.url);
const SCOPE = 'https://lab.example/top-parking/';
const source = readFileSync(new URL('sw.js', SITE), 'utf8');
const PUBLISHED = 'origin/main';
const cacheNameOf = (worker) => worker.match(/const CACHE = '([^']+)'/)?.[1];
const currentCache = cacheNameOf(source);

const needsNewCache = ({ changedFiles, publishedWorker, worker }) => changedFiles.length > 0
  && publishedWorker !== null && cacheNameOf(publishedWorker) === cacheNameOf(worker);

const git = (...parameters) => {
  try {
    return execFileSync('git', parameters, { cwd: new URL('../', import.meta.url), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
};

const siteFiles = (folder = '') => readdirSync(new URL(folder, SITE), { withFileTypes: true })
  .flatMap((entry) => (entry.isDirectory() ? siteFiles(`${folder}${entry.name}/`) : [`${folder}${entry.name}`]));

const offline = async () => { throw new TypeError('offline'); };

const serverWith = (version, filesBeforeFailure = Infinity) => {
  let served = 0;
  return async (request) => {
    served += 1;
    return served > filesBeforeFailure ? offline() : { ok: true, text: `${version} ${request.url}` };
  };
};

const startWorker = ({ cacheNames = [], cacheName = currentCache, fetch = offline, stores = new Map(cacheNames.map((name) => [name, new Map()])) } = {}) => {
  const listeners = {};
  const added = [];
  const urlOf = (request) => new URL(request.url ?? request, SCOPE).href.split('?')[0];
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const entries = stores.get(name);
    return {
      addAll: async (requests) => {
        for (const request of requests) {
          added.push(request);
          entries.set(urlOf(request), (await fetch(request)).text);
        }
      },
      match: async (request) => entries.get(urlOf(request)),
      put: async (request, response) => { entries.set(urlOf(request), response); },
    };
  };
  const self = {
    addEventListener: (type, listener) => { listeners[type] = listener; },
    registration: { scope: SCOPE }, clients: { claim: async () => {} }, skipWaiting: async () => {},
  };
  const caches = { open, keys: async () => [...stores.keys()], delete: async (name) => stores.delete(name) };
  runInNewContext(source.replace(`'${currentCache}'`, `'${cacheName}'`), { self, caches, fetch, Response, Request: class { constructor(url, options) { Object.assign(this, { url, ...options }); } } });
  const send = async (type, request) => {
    const waits = [];
    let answer;
    listeners[type]({ request, waitUntil: (promise) => waits.push(promise), respondWith: (promise) => { answer = promise; } });
    const response = await answer;
    await Promise.all(waits);
    return response;
  };
  return { send, added, stores };
};

const answersOf = async (worker) => {
  const answers = [];
  for (const { url } of worker.added) answers.push(await worker.send('fetch', { method: 'GET', url: new URL(url, SCOPE).href }));
  return answers;
};

test('every file of site is in the offline list', async () => {
  const worker = startWorker({ fetch: serverWith('saved') });
  await worker.send('install');
  const listed = worker.added.map(({ url }) => url);
  assert.deepEqual(listed.toSorted(), ['./', ...siteFiles().filter((file) => file !== 'sw.js')].toSorted());
  assert.ok(worker.added.every(({ cache }) => cache === 'reload'));
});

test('a new version removes only the old copies of this game', async () => {
  const others = ['rosmarino-4', 'top-pop-3', 'my-top-parking-1', 'top-parking'];
  const worker = startWorker({ cacheNames: [...others, 'top-parking-0', currentCache] });
  await worker.send('activate');
  assert.match(currentCache, /^top-parking-\d+$/);
  assert.deepEqual([...worker.stores.keys()], [...others, currentCache]);
});

test('without network the saved copy answers, and only inside this game', async () => {
  const worker = startWorker({ fetch: serverWith('saved', siteFiles().length) });
  await worker.send('install');
  assert.equal(await worker.send('fetch', { method: 'GET', url: `${SCOPE}game.js?again` }), 'saved game.js');
  assert.equal(await worker.send('fetch', { method: 'GET', url: SCOPE }), 'saved ./');
  assert.equal(await worker.send('fetch', { method: 'GET', url: 'https://lab.example/top-pet/game.js' }), undefined);
  assert.equal(await worker.send('fetch', { method: 'POST', url: SCOPE }), undefined);
});

test('with the network a changed file never enters the copy in use', async () => {
  let version = 'old';
  const requested = [];
  const worker = startWorker({ fetch: async ({ url }) => { requested.push(url); return { ok: true, text: `${version} ${url}` }; } });
  await worker.send('install');
  version = 'new';
  requested.length = 0;
  const expected = worker.added.map(({ url }) => `old ${url}`);
  assert.deepEqual(await answersOf(worker), expected);
  assert.deepEqual(await answersOf(worker), expected);
  assert.deepEqual(requested, []);
});

test('a file outside the copy comes from the network and is not saved', async () => {
  const worker = startWorker({ fetch: serverWith('online') });
  await worker.send('install');
  const saved = worker.stores.get(currentCache).size;
  const url = `${SCOPE}unlisted.js`;
  assert.equal((await worker.send('fetch', { method: 'GET', url })).text, `online ${url}`);
  assert.equal(worker.stores.get(currentCache).size, saved);
});

test('an installation interrupted after a few files leaves the previous version whole, and a later one replaces it', async () => {
  const stores = new Map();
  const previous = startWorker({ stores, fetch: serverWith('old', siteFiles().length) });
  await previous.send('install');
  const oldAnswers = previous.added.map(({ url }) => `old ${url}`);
  const interrupted = startWorker({ stores, cacheName: 'top-parking-next', fetch: serverWith('new', 5) });
  await assert.rejects(interrupted.send('install'), /offline/);
  assert.equal(stores.get('top-parking-next').size, 5);
  assert.deepEqual(await answersOf(previous), oldAnswers);
  const next = startWorker({ stores, cacheName: 'top-parking-next', fetch: serverWith('new', siteFiles().length) });
  await next.send('install');
  assert.deepEqual(await answersOf(previous), oldAnswers);
  await next.send('activate');
  assert.deepEqual([...stores.keys()], ['top-parking-next']);
  assert.deepEqual(await answersOf(next), next.added.map(({ url }) => `new ${url}`));
});

test('a new cache name is needed only when published files change under the same name', () => {
  const worker = (name) => `const CACHE = '${name}';`;
  const publication = { changedFiles: ['site/game.js'], publishedWorker: worker('top-parking-1'), worker: worker('top-parking-1') };
  assert.equal(needsNewCache(publication), true);
  assert.equal(needsNewCache({ ...publication, worker: worker('top-parking-2') }), false);
  assert.equal(needsNewCache({ ...publication, changedFiles: [] }), false);
  assert.equal(needsNewCache({ ...publication, publishedWorker: null }), false);
});

test('changes to the published site come with a new cache name', (context) => {
  if (git('rev-parse', '--verify', `${PUBLISHED}^{commit}`) === null) {
    context.skip(`git or ${PUBLISHED} is not available`);
    return;
  }
  const changedFiles = [git('diff', '--name-only', PUBLISHED, '--', 'site'), git('ls-files', '--others', '--exclude-standard', '--', 'site')]
    .flatMap((list) => list.split('\n').filter(Boolean));
  const publishedWorker = git('show', `${PUBLISHED}:site/sw.js`);
  assert.ok(
    !needsNewCache({ changedFiles, publishedWorker, worker: source }),
    `site/ differs from ${PUBLISHED}: raise the number of CACHE in site/sw.js, now ${currentCache}. Changed: ${changedFiles.join(', ')}`,
  );
});

test('a file the server had redirected is answered as a plain one, which a page needs to open', async () => {
  const redirected = Object.defineProperty(new Response('<!doctype html>', { headers: { 'Content-Type': 'text/html' } }), 'redirected', { value: true });
  const worker = startWorker({ stores: new Map([[currentCache, new Map([[`${SCOPE}index.html`, redirected]])]]) });
  const answer = await worker.send('fetch', { method: 'GET', url: `${SCOPE}index.html` });
  assert.equal(answer.redirected, false);
  assert.equal(answer.headers.get('Content-Type'), 'text/html');
  assert.equal(await answer.text(), '<!doctype html>');
});

const createBrowser = () => {
  const registered = [];
  return { registered, serviceWorker: { register: (file) => { registered.push(file); return Promise.reject(new Error('refused')); } } };
};

test('embedded game registers nothing', () => {
  const { registered, serviceWorker } = createBrowser();
  saveForOffline({ mode: readMode({ hash: '#incorporato', isTop: false }), protocol: 'https:', serviceWorker });
  assert.deepEqual(registered, []);
});

test('on a computer the page with the frame registers the copy, and the game in its screen does not repeat it', () => {
  const { registered, serviceWorker } = createBrowser();
  const [, address] = readFileSync(new URL('device.js', SITE), 'utf8').match(/<iframe id="screen"[^>]* src="([^"]+)"/);
  const { hash, pathname } = new URL(address, SCOPE);
  [{ hash: '', isTop: true }, { hash, isTop: false }].forEach((place) => saveForOffline({ mode: readMode(place), protocol: 'https:', serviceWorker }));
  assert.deepEqual(registered, ['sw.js']);
  assert.ok(siteFiles().includes(pathname.replace('/top-parking/', '')));
});

test('a refusal, a browser without service workers and a local file are ignored', () => {
  const { registered, serviceWorker } = createBrowser();
  saveForOffline({ mode: 'page', protocol: 'file:', serviceWorker });
  assert.doesNotThrow(() => saveForOffline({ mode: 'page', protocol: 'https:', serviceWorker: undefined }));
  assert.deepEqual(registered, []);
  saveForOffline({ mode: 'page', protocol: 'http:', serviceWorker });
  assert.deepEqual(registered, ['sw.js']);
});
