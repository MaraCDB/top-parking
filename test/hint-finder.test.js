import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHintFinder } from '../site/hint-finder.js';
import { createPiece } from '../site/rules.js';

function fakeWorker() {
  const worker = { sent: [], isTerminated: false };
  worker.postMessage = (message) => worker.sent.push(message);
  worker.terminate = () => { worker.isTerminated = true; };
  worker.answer = (request, move) => worker.onmessage({ data: { request, move } });
  return worker;
}

const pageHint = (pieces) => `page ${pieces}`;

test('an old answer is discarded', async () => {
  const worker = fakeWorker();
  const finder = createHintFinder({ createWorker: () => worker, findHint: pageHint });
  const first = finder.ask('one');
  const second = finder.ask('two');
  worker.answer(worker.sent[0].request, 'move one');
  worker.answer(worker.sent[1].request, 'move two');
  assert.equal(await first, undefined);
  assert.equal(await second, 'move two');
  const cancelled = finder.ask('three');
  finder.cancel();
  worker.answer(worker.sent[2].request, 'move three');
  assert.equal(await cancelled, undefined);
});

test('a missing worker falls back to the page', async () => {
  let attempts = 0;
  const finder = createHintFinder({
    createWorker: () => {
      attempts += 1;
      throw new Error('no worker');
    },
    findHint: pageHint,
  });
  assert.equal(await finder.ask('one'), 'page one');
  assert.equal(await finder.ask('two'), 'page two');
  assert.equal(attempts, 1);
});

test('a worker error falls back to the page', async () => {
  const worker = fakeWorker();
  const finder = createHintFinder({ createWorker: () => worker, findHint: pageHint });
  const asked = finder.ask('one');
  worker.onerror();
  assert.equal(await asked, 'page one');
  assert.equal(worker.isTerminated, true);
  assert.equal(await finder.ask('two'), 'page two');
  assert.equal(worker.sent.length, 1);
});

test('the worker answers with the number of the request', async () => {
  const posted = [];
  globalThis.self = { postMessage: (message) => posted.push(message) };
  await import('../site/hint-worker.js');
  globalThis.self.onmessage({ data: { request: 7, pieces: [createPiece('ambulance', 'v', 3, 2)] } });
  delete globalThis.self;
  assert.deepEqual(posted, [{ request: 7, move: { id: 'ambulance', row: 0, col: 2, isOut: true } }]);
});
