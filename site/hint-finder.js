/**
 * Asks a Worker for hints and computes them in the page if the Worker cannot be used.
 * `ask` resolves to the move, or to undefined when a later ask or `cancel` made the answer old.
 */
export function createHintFinder({ createWorker, findHint }) {
  let worker = null;
  let isBroken = false;
  let request = 0;
  let pending = null;

  const settle = (move) => {
    pending?.resolve(move);
    pending = null;
  };

  const dropWorker = () => {
    worker?.terminate();
    worker = null;
    isBroken = true;
  };

  const startWorker = () => {
    try {
      worker = createWorker();
      worker.onmessage = ({ data }) => {
        if (data.request === pending?.request) settle(data.move);
      };
      worker.onerror = () => {
        dropWorker();
        if (pending) settle(findHint(pending.pieces, pending.size));
      };
    } catch {
      dropWorker();
    }
  };

  return {
    ask(pieces, size) {
      settle(undefined);
      request += 1;
      if (!worker && !isBroken) startWorker();
      if (isBroken) return Promise.resolve(findHint(pieces, size));
      return new Promise((resolve) => {
        pending = { request, pieces, size, resolve };
        worker.postMessage({ request, pieces, size });
      });
    },
    cancel: () => settle(undefined),
  };
}
