const RESONANCE_WIDTH = 0.35;
const HARMONICS = 16;
const HIGHEST = 7000;

function strikes({ ring, noise }, times, { pitch, partials, tail, click }) {
  times.forEach(([at, strength, seconds = tail]) => {
    ring(pitch, seconds, { at, partials, volume: 0.2 * strength, attack: 0.002 });
    noise(click, 0.02, { at, volume: 0.25 * strength, attack: 0.002 });
  });
}

function reed({ tone, noise }, { at, seconds, pitch, formants, volume = 0.5, puff, wobble }) {
  const [, middle] = pitch;
  const numbers = Array.from({ length: HARMONICS }, (_, index) => index + 1).filter((number) => number * middle < HIGHEST);
  const shares = numbers.map((number) => formants.reduce((sum, [center, share]) => sum + share * Math.exp(-((Math.log2((number * middle) / center) / RESONANCE_WIDTH) ** 2)), 0.06 / number));
  const total = shares.reduce((sum, share) => sum + share, 0);
  numbers.forEach((number, index) => tone(pitch.map((value) => value * number), seconds, {
    at, type: 'sine', volume: (volume * shares[index]) / total, attack: 0.012, hold: 0.7, wobble: wobble && { rate: wobble.rate, depth: wobble.depth * number },
  }));
  noise(puff, seconds * 0.8, { at, volume: 0.09, q: 0.7, attack: 0.015 });
}

function honks(kit, pairs, { squeeze, release, formants, puff, wobble }) {
  pairs.forEach(([at, height, gap]) => {
    [[at, squeeze], [at + gap, release]].forEach(([from, { pitch, seconds, volume }]) => {
      reed(kit, { at: from, seconds, pitch: pitch.map((value) => value * height), formants, puff, wobble, volume });
    });
  });
}

/** The bells to choose from: `title` for the page, `gain` and `make` as in the recipes of the game. */
export const BELLS = {
  D: {
    title: 'Piccolo e squillante',
    gain: 0.35,
    make: (kit) => strikes(kit, [
      [0, 0.8, 0.2], [0.055, 0.7, 0.2], [0.11, 1, 0.2], [0.165, 0.8, 0.45],
      [0.42, 0.8, 0.2], [0.475, 0.7, 0.2], [0.53, 1, 0.2], [0.585, 0.9, 0.85],
    ], { pitch: 2350, partials: [[1, 1], [1.004, 0.8], [1.73, 0.45], [1.738, 0.3], [2.62, 0.25]], click: 6000 }),
  },
  E: {
    title: 'Grande, din don',
    gain: 0.41,
    make: (kit) => {
      const partials = [[1, 1], [1.006, 0.7], [2.03, 0.55], [2.045, 0.4], [3.17, 0.3], [4.6, 0.12]];
      strikes(kit, [[0, 1, 0.85]], { pitch: 988, partials, click: 3200 });
      strikes(kit, [[0.42, 1, 1.05]], { pitch: 740, partials, click: 2600 });
    },
  },
  F: {
    title: 'Vecchio, che traballa',
    gain: 0.48,
    make: (kit) => {
      const times = [0, 0.085, 0.15, 0.26, 0.33, 0.6, 0.67, 0.78, 0.85, 0.98];
      strikes(kit, times.map((at, index) => [at, index % 3 ? 0.6 : 1]), { pitch: 1420, tail: 0.3, partials: [[1, 1], [1.023, 0.9], [1.41, 0.7], [2.17, 0.5], [2.9, 0.4]], click: 2400 });
      times.forEach((at) => [0.022, 0.041].forEach((delay) => kit.noise(3600, 0.016, { at: at + delay, q: 4, volume: 0.35, attack: 0.002 })));
    },
  },
  G: {
    title: 'Piccola, stridula',
    gain: 0.4,
    make: (kit) => honks(kit, [[0, 1, 0.17], [0.44, 1.03, 0.17]], {
      squeeze: { pitch: [470, 520, 430], seconds: 0.14, volume: 0.5 },
      release: { pitch: [700, 780, 730], seconds: 0.12, volume: 0.4 },
      formants: [[1500, 1], [3100, 0.7]], puff: 3000,
    }),
  },
  H: {
    title: 'Grossa, profonda',
    gain: 0.56,
    make: (kit) => honks(kit, [[0, 1, 0.31], [0.68, 0.97, 0.31]], {
      squeeze: { pitch: [165, 185, 138], seconds: 0.28, volume: 0.55 },
      release: { pitch: [225, 262, 240], seconds: 0.2, volume: 0.4 },
      formants: [[620, 1], [1350, 0.6], [2600, 0.2]], puff: 1100, wobble: { rate: 31, depth: 4 },
    }),
  },
  I: {
    title: 'Veloce, buffa',
    gain: 0.42,
    make: (kit) => honks(kit, [[0, 1, 0.1], [0.24, 1.26, 0.1]], {
      squeeze: { pitch: [250, 350, 210], seconds: 0.09, volume: 0.5 },
      release: { pitch: [420, 640, 560], seconds: 0.1, volume: 0.45 },
      formants: [[950, 1], [1900, 0.8]], puff: 1900, wobble: { rate: 24, depth: 14 },
    }),
  },
};

/** The two families of bells, with their versions. */
export const BELL_GROUPS = [['Campanelli da bici', ['D', 'E', 'F']], ['Trombette da clown', ['G', 'H', 'I']]];

/** The recipe name of one bell. */
export const bellName = (version) => `bell-${version}`;

/** Every bell, ready for `createSounds`. */
export const BELL_RECIPES = Object.fromEntries(Object.entries(BELLS).map(([version, recipe]) => [bellName(version), recipe]));
