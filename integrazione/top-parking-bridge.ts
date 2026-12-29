/**
 * Bridge between Top Pop Ville (host) and Top Parking (same-origin iframe).
 * Protocol: integrazione/PROTOCOLLO.md in the top-parking repository. Copy this file with the sync script.
 */
export const TOP_PARKING_PROTOCOL = 1;

export type TopParkingKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' | 'a' | 'b';

/** Owned by the game: the host stores it as it is and reads only `levels` and `won`. */
export interface TopParkingState {
  /** The finished levels, by id. */
  levels: Record<string, unknown>;
  /** Ids of the awards already won. */
  won: string[];
  [key: string]: unknown;
}

export interface TopParkingCatalog {
  levels: string[];
  vehicles: string[];
  awards: string[];
  fences: string[];
}

export interface TopParkingOptions {
  /** A positioned element: the game covers it completely. */
  container: HTMLElement;
  /** For example `${import.meta.env.BASE_URL}top-parking/index.html` */
  url: string;
  /** `null` the first time. */
  state: TopParkingState | null;
  sound: boolean;
  reducedMotion: boolean;
  onState: (state: TopParkingState) => void;
  /** Always called once, also after an error, with the latest state known: the one received at the opening when the game sent none. */
  onClose: (state: TopParkingState | null) => void;
  /** `version`, `open`, `state` or `timeout`; the game closes right after. */
  onError?: (code: string) => void;
}

export interface TopParkingHandle {
  key: (key: TopParkingKey, down: boolean) => void;
  pause: (on: boolean) => void;
  /** Asks the game to save and close; `onClose` always follows, within one second. */
  close: () => void;
}

const PREFIX = 'top-parking:';
const START_TIMEOUT = 15_000;
const CLOSE_TIMEOUT = 1000;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Tells whether a value can be kept as the state of Top Parking. */
export function isTopParkingState(value: unknown): value is TopParkingState {
  return isObject(value) && isObject(value.levels) && Array.isArray(value.won);
}

/** Opens the game over the container and keeps the host informed until it closes. */
export function openTopParking(options: TopParkingOptions): TopParkingHandle {
  const frame = document.createElement('iframe');
  frame.title = 'Top Parking';
  frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0';
  let phase: 'starting' | 'open' | 'closing' | 'closed' = 'starting';
  let isPaused = false;
  let lastState = options.state;

  const send = (type: string, content: Record<string, unknown> = {}) =>
    frame.contentWindow?.postMessage({ type: PREFIX + type, version: TOP_PARKING_PROTOCOL, ...content }, location.origin);

  const finish = () => {
    if (phase === 'closed') return;
    phase = 'closed';
    clearTimeout(startTimer);
    clearTimeout(closeTimer);
    removeEventListener('message', receive);
    frame.remove();
    options.onClose(lastState);
  };

  const fail = (code: string) => {
    try {
      options.onError?.(code);
    } finally {
      finish();
    }
  };

  const keepState = (state: unknown) => {
    if (!isTopParkingState(state)) return;
    lastState = state;
    options.onState(state);
  };

  const start = () => {
    if (phase !== 'starting') return;
    phase = 'open';
    clearTimeout(startTimer);
    const { state, sound, reducedMotion } = options;
    send('open', { state, sound, reducedMotion });
    if (isPaused) send('pause', { on: true });
    frame.focus();
  };

  const receive = ({ origin, source, data }: MessageEvent<unknown>) => {
    if (origin !== location.origin || source !== frame.contentWindow) return;
    if (!isObject(data) || data.version !== TOP_PARKING_PROTOCOL) return;
    if (data.type === `${PREFIX}ready`) start();
    else if (data.type === `${PREFIX}state`) keepState(data.state);
    else if (data.type === `${PREFIX}error`) fail(String(data.code));
    else if (data.type === `${PREFIX}close`) {
      try {
        keepState(data.state);
      } finally {
        finish();
      }
    }
  };

  const startTimer = setTimeout(() => fail('timeout'), START_TIMEOUT);
  let closeTimer: ReturnType<typeof setTimeout> | undefined;
  addEventListener('message', receive);
  frame.src = `${options.url}#incorporato`;
  options.container.append(frame);

  return {
    key: (key, down) => send('key', { key, down }),
    pause: (on) => {
      isPaused = on;
      send('pause', { on });
    },
    close: () => {
      if (phase !== 'starting' && phase !== 'open') return;
      phase = 'closing';
      clearTimeout(startTimer);
      closeTimer = setTimeout(finish, CLOSE_TIMEOUT);
      send('close');
    },
  };
}
