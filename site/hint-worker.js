import { findHint } from './search.js';

self.onmessage = ({ data: { request, pieces, size } }) => self.postMessage({ request, move: findHint(pieces, size) });
