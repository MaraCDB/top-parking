const LEAD = 0.01;
const ATTACK = 0.008;
const RELEASE = 0.01;
const FADED = 0.004;
const WOOD = [[1, 1], [2.4, 0.4], [4.1, 0.15]];
const COWBELL = [[1, 1], [1.504, 0.8], [2.7, 0.3]];
const BIKE_BELL = [[1, 1], [1.004, 0.8], [1.73, 0.45], [1.738, 0.3], [2.62, 0.25]];

const chain = (...nodes) => nodes.reduce((from, to) => { from.connect(to); return to; });

function glide(param, values, from, seconds) {
  const [first, ...others] = [values].flat();
  param.setValueAtTime(first, from);
  others.forEach((value, index) => param.exponentialRampToValueAtTime(value, from + (seconds * (index + 1)) / others.length));
}

function createKit(context, output, start) {
  function envelope(from, seconds, { volume = 0.2, attack = ATTACK, hold = 0 }) {
    const node = context.createGain();
    const fadeEnd = from + seconds - RELEASE;
    node.gain.setValueAtTime(0, from);
    node.gain.linearRampToValueAtTime(volume, from + attack);
    if (hold) node.gain.setValueAtTime(volume, from + attack + (seconds - attack - RELEASE) * hold);
    node.gain.exponentialRampToValueAtTime(volume * FADED, fadeEnd);
    node.gain.linearRampToValueAtTime(0, from + seconds);
    return node;
  }

  function bandOf(frequency, q, from, seconds) {
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    glide(filter.frequency, frequency, from, seconds);
    return filter;
  }

  function run(source, from, seconds) {
    source.start(from);
    source.stop(from + seconds);
  }

  function tone(pitch, seconds, { at = 0, type = 'triangle', wobble, ...shape } = {}) {
    const from = start + at;
    const source = context.createOscillator();
    source.type = type;
    glide(source.frequency, pitch, from, seconds);
    if (wobble) {
      const wave = context.createOscillator();
      const depth = context.createGain();
      wave.frequency.value = wobble.rate;
      depth.gain.value = wobble.depth;
      chain(wave, depth).connect(source.frequency);
      run(wave, from, seconds);
    }
    chain(source, envelope(from, seconds, shape), output);
    run(source, from, seconds);
  }

  function noise(band, seconds, { at = 0, q = 1, ...shape } = {}) {
    const from = start + at;
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate);
    const samples = buffer.getChannelData(0);
    samples.forEach((_, index) => { samples[index] = Math.random() * 2 - 1; });
    const source = context.createBufferSource();
    source.buffer = buffer;
    chain(source, bandOf(band, q, from, seconds), envelope(from, seconds, shape), output);
    run(source, from, seconds);
  }

  function ring(pitch, seconds, { volume = 0.2, partials, ...options }) {
    partials.forEach(([ratio, share]) => tone(pitch * ratio, seconds / Math.sqrt(ratio), { type: 'sine', ...options, volume: volume * share }));
  }

  return { tone, noise, ring };
}

/** The sounds of the game: `make` schedules the notes with the kit, `gain` evens out the loudness between sounds. */
export const RECIPES = {
  pick: {
    gain: 1.45,
    make: ({ tone }) => tone([330, 820], 0.12, { type: 'sine', hold: 0.4 }),
  },
  drop: {
    gain: 1.76,
    make: ({ ring }) => {
      ring(587, 0.09, { partials: WOOD, attack: 0.005 });
      ring(440, 0.12, { at: 0.08, partials: WOOD, attack: 0.005 });
    },
  },
  home: {
    gain: 0.51,
    make: ({ tone, noise }) => {
      tone([420, 1250], 0.36, { type: 'sine', attack: 0.03, hold: 0.8, wobble: { rate: 9, depth: 18 } });
      noise(1800, 0.05, { at: 0.4, volume: 0.45 });
      tone([420, 210], 0.12, { at: 0.4, volume: 0.25 });
    },
  },
  barrier: {
    gain: 0.92,
    make: ({ tone }) => {
      tone([260, 520, 440], 0.75, { hold: 0.2, wobble: { rate: 17, depth: 85 } });
      tone([520, 1040, 880], 0.5, { type: 'sine', volume: 0.08, wobble: { rate: 17, depth: 150 } });
    },
  },
  leave: {
    gain: 1.12,
    make: ({ ring }) => [0, 1, 2, 3, 4, 5, 6, 7].forEach((step) => ring(step % 2 ? 784 : 1047, 0.3, { at: step * 0.17, partials: [[1, 1], [3, 0.2]], volume: 0.2 * 0.86 ** step })),
  },
  win: {
    gain: 0.61,
    make: ({ ring }) => {
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((pitch, index) => ring(pitch, 0.45, { at: index * 0.13, partials: [[1, 1], [3, 0.25], [4, 0.1]] }));
      [1047, 1319, 1568].forEach((pitch) => ring(pitch, 0.85, { at: 0.95, volume: 0.12, partials: [[1, 1], [3, 0.2]] }));
    },
  },
  sticker: {
    gain: 0.92,
    make: ({ tone, noise }) => {
      noise([900, 3600], 0.28, { q: 2, volume: 0.4, attack: 0.1, hold: 0.8 });
      noise(800, 0.07, { at: 0.36, volume: 0.6 });
      tone([380, 190], 0.12, { at: 0.36, volume: 0.35 });
    },
  },
  cow: {
    gain: 1.01,
    make: ({ ring }) => [[0, 562], [0.2, 562], [0.45, 500]].forEach(([at, pitch]) => ring(pitch, 0.28, { at, type: 'triangle', partials: COWBELL, attack: 0.005 })),
  },
  duck: {
    gain: 0.59,
    make: ({ tone }) => [[0, 0.17], [0.23, 0.26]].forEach(([at, seconds]) => tone([850, 1450, 900], seconds, { at, attack: 0.02, hold: 0.5, wobble: { rate: 45, depth: 40 } })),
  },
  bell: {
    gain: 0.35,
    make: ({ ring, noise }) => [
      [0, 0.8, 0.2], [0.055, 0.7, 0.2], [0.11, 1, 0.2], [0.165, 0.8, 0.45],
      [0.42, 0.8, 0.2], [0.475, 0.7, 0.2], [0.53, 1, 0.2], [0.585, 0.9, 0.85],
    ].forEach(([at, strength, seconds]) => {
      ring(2350, seconds, { at, partials: BIKE_BELL, volume: 0.2 * strength, attack: 0.002 });
      noise(6000, 0.02, { at, volume: 0.25 * strength, attack: 0.002 });
    }),
  },
};

/** The names that `play` accepts. */
export const SOUNDS = Object.freeze(Object.keys(RECIPES));

const VOICES = { bike: 'bell', cow: 'cow', tub: 'duck' };

/** The sound a vehicle makes when it is taken: its own voice, or the common one. */
export const soundOf = (kind) => (Object.hasOwn(VOICES, kind) ? VOICES[kind] : 'pick');

function createOutput(context) {
  const limiter = context.createDynamicsCompressor();
  const settings = { threshold: -10, knee: 8, ratio: 8, attack: 0.003, release: 0.15 };
  Object.entries(settings).forEach(([name, value]) => { limiter[name].value = value; });
  limiter.connect(context.destination);
  return limiter;
}

/**
 * The player of the sounds. `isOn` is the starting choice and `createContext` makes the audio context, at the first `unlock`.
 * Call `unlock` at every touch: it opens the audio, and wakes it when the phone has stopped it.
 * `play(name, delay)` starts a sound now or some seconds later. It never fails: without sound, before the first touch or without audio support it does nothing.
 */
export function createSounds({ createContext, isOn }) {
  let context = null;
  let output = null;
  let isAllowed = isOn;
  let isPaused = false;
  let isTouched = false;
  let isWaking = false;
  let waiting = [];

  function open() {
    try {
      return createContext() ?? null;
    } catch {
      return null;
    }
  }

  function schedule({ gain, make }, delay) {
    output ??= createOutput(context);
    const level = context.createGain();
    level.gain.value = gain;
    level.connect(output);
    make(createKit(context, level, context.currentTime + LEAD + delay));
  }

  async function wake() {
    if (!isTouched || !isAllowed || isPaused) return;
    context ??= open();
    if (!context || context.state === 'running') return;
    isWaking = true;
    try {
      await context.resume();
    } catch {
      waiting = [];
    }
    isWaking = false;
    const missed = waiting;
    waiting = [];
    missed.forEach(({ name, delay }) => play(name, delay));
  }

  function silence() {
    waiting = [];
    output?.disconnect();
    output = null;
    context?.suspend().catch(() => {});
  }

  function apply() {
    if (isAllowed && !isPaused) wake();
    else silence();
  }

  function play(name, delay = 0) {
    if (!context || !isAllowed || isPaused || !Object.hasOwn(RECIPES, name)) return;
    if (context.state === 'running') schedule(RECIPES[name], delay);
    else if (isWaking) waiting = delay ? [...waiting, { name, delay }] : [{ name, delay }];
  }

  return {
    unlock() {
      isTouched = true;
      wake();
    },
    play,
    setOn(on) {
      isAllowed = on;
      apply();
    },
    pause(on) {
      isPaused = on;
      apply();
    },
  };
}
