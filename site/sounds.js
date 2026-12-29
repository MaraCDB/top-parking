const LEAD = 0.01;
const ATTACK = 0.008;
const RELEASE = 0.01;
const FADED = 0.004;
const BELL_PARTIALS = [[1, 1], [2.76, 0.3], [5.4, 0.1]];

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

  function filterOf(type, frequency, q, from, seconds) {
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    glide(filter.frequency, frequency, from, seconds);
    return filter;
  }

  function run(source, from, seconds) {
    source.start(from);
    source.stop(from + seconds);
  }

  function tone(pitch, seconds, { at = 0, type = 'triangle', cutoff, wobble, ...shape } = {}) {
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
    const filters = cutoff ? [filterOf('lowpass', cutoff, 2, from, seconds)] : [];
    chain(source, ...filters, envelope(from, seconds, shape), output);
    run(source, from, seconds);
  }

  function noise(band, seconds, { at = 0, q = 1, ...shape } = {}) {
    const from = start + at;
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate);
    const samples = buffer.getChannelData(0);
    samples.forEach((_, index) => { samples[index] = Math.random() * 2 - 1; });
    const source = context.createBufferSource();
    source.buffer = buffer;
    chain(source, filterOf('bandpass', band, q, from, seconds), envelope(from, seconds, shape), output);
    run(source, from, seconds);
  }

  function ring(pitch, seconds, { volume = 0.2, partials = BELL_PARTIALS, ...options } = {}) {
    partials.forEach(([ratio, share]) => tone(pitch * ratio, seconds / Math.sqrt(ratio), { type: 'sine', ...options, volume: volume * share }));
  }

  return { tone, noise, ring };
}

function brass({ tone }, notes, at, seconds) {
  const cutoff = [700, 2600, 1500, 1000];
  notes.forEach((pitch) => [0.997, 1.003].forEach((detune) => tone(pitch * detune, seconds, { at, type: 'sawtooth', cutoff, volume: 0.05, attack: 0.02, hold: 0.5 })));
}

/** The sounds of the game: `make` schedules the notes with the kit, `gain` evens out the loudness between sounds. */
export const RECIPES = {
  pick: {
    gain: 1.45,
    make: ({ tone }) => tone([330, 820], 0.12, { type: 'sine', hold: 0.4 }),
  },
  drop: {
    gain: 1.32,
    make: ({ tone, noise }) => {
      tone([680, 270], 0.14, { type: 'sine', hold: 0.3 });
      noise(900, 0.05, { at: 0.09, volume: 0.2 });
    },
  },
  home: {
    gain: 0.68,
    make: ({ ring }) => {
      ring(784, 0.3);
      ring(1175, 0.6, { at: 0.13 });
    },
  },
  barrier: {
    gain: 1.99,
    make: ({ tone, noise }) => {
      [0, 1, 2, 3, 4, 5].forEach((step) => {
        noise(1500 + step * 260, 0.035, { at: step * 0.075, q: 3, volume: 0.35 });
        tone(330 * 1.12 ** step, 0.06, { at: step * 0.075, volume: 0.13 });
      });
      tone([740, 990], 0.16, { at: 0.46, volume: 0.16 });
    },
  },
  leave: {
    gain: 1.07,
    make: ({ tone, noise }) => {
      [660, 495, 660, 495, 740, 555].forEach((pitch, index) => tone([pitch * 0.94, pitch, pitch], 0.17, {
        at: index * 0.18, type: 'square', cutoff: 1500, volume: 0.09 * 0.9 ** index, hold: 0.6, wobble: { rate: 28, depth: 14 },
      }));
      noise([500, 1300], 0.35, { at: 1.12, volume: 0.22, attack: 0.06 });
      tone([500, 1150], 0.2, { at: 1.2, type: 'sine', volume: 0.12 });
    },
  },
  win: {
    gain: 0.92,
    make: (kit) => {
      [0, 0.14, 0.28].forEach((at) => brass(kit, [392, 494, 587], at, 0.13));
      brass(kit, [523, 659, 784, 1047], 0.44, 1.2);
    },
  },
  sticker: {
    gain: 0.6,
    make: ({ ring }) => [1047, 1319, 1568, 2093].forEach((pitch, index) => ring(pitch, 0.35, { at: index * 0.08, partials: [[1, 1], [2, 0.2]] })),
  },
  cow: {
    gain: 0.72,
    make: ({ tone }) => {
      tone([150, 196, 185, 135], 0.9, { type: 'sawtooth', cutoff: [280, 1000, 900, 350], attack: 0.07, hold: 0.6 });
      tone([302, 390, 372, 272], 0.9, { cutoff: [300, 1100, 900, 400], volume: 0.1, attack: 0.07, hold: 0.6 });
    },
  },
  duck: {
    gain: 1.03,
    make: ({ tone }) => [0, 0.2].forEach((at) => {
      tone([430, 520, 340], 0.16, { at, type: 'sawtooth', cutoff: [900, 2200, 900], volume: 0.16, hold: 0.5, wobble: { rate: 65, depth: 45 } });
    }),
  },
  bell: {
    gain: 0.61,
    make: ({ ring }) => [0, 0.06, 0.12, 0.18, 0.36, 0.42, 0.48, 0.54].forEach((at) => ring(1760, 0.3, { at, partials: [[1, 1], [1.51, 0.5], [2.4, 0.2]] })),
  },
};

/** The names that `play` accepts. */
export const SOUNDS = Object.freeze(Object.keys(RECIPES));

const VOICES = { cow: 'cow', tub: 'duck', bike: 'bell' };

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
 * `play` never fails: without sound, before the first touch or without audio support it does nothing.
 */
export function createSounds({ createContext, isOn, recipes = RECIPES }) {
  let context = null;
  let output = null;
  let isAllowed = isOn;
  let isPaused = false;
  let isTouched = false;
  let isWaking = false;
  let waitingName = null;

  function open() {
    try {
      return createContext() ?? null;
    } catch {
      return null;
    }
  }

  function schedule({ gain, make }) {
    output ??= createOutput(context);
    const level = context.createGain();
    level.gain.value = gain;
    level.connect(output);
    make(createKit(context, level, context.currentTime + LEAD));
  }

  async function wake() {
    if (!isTouched || !isAllowed || isPaused) return;
    context ??= open();
    if (!context || context.state === 'running') return;
    isWaking = true;
    try {
      await context.resume();
    } catch {
      waitingName = null;
    }
    isWaking = false;
    const name = waitingName;
    waitingName = null;
    if (name) play(name);
  }

  function silence() {
    waitingName = null;
    output?.disconnect();
    output = null;
    context?.suspend().catch(() => {});
  }

  function apply() {
    if (isAllowed && !isPaused) wake();
    else silence();
  }

  function play(name) {
    if (!context || !isAllowed || isPaused || !Object.hasOwn(recipes, name)) return;
    if (context.state === 'running') schedule(recipes[name]);
    else if (isWaking) waitingName = name;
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
