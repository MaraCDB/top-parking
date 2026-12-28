import { findHint } from './search.js';

self.onmessage = ({ data: { request, pieces } }) => self.postMessage({ request, move: findHint(pieces) });
