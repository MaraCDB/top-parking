import { RECIPES, SOUNDS } from '../site/sounds.js';

const WOOD = [[1, 1], [2.4, 0.4], [4.1, 0.15]];
const COWBELL = [[1, 1], [1.504, 0.8], [2.7, 0.3]];

const VARIANTS = {
  pick: {
    B: { gain: 1.3, make: ({ ring }) => ring(880, 0.15, { partials: WOOD, attack: 0.005, hold: 0.25 }) },
    C: {
      gain: 1.06,
      make: ({ tone }) => tone([85, 150, 120], 0.34, { type: 'sawtooth', cutoff: [700, 1600, 700], attack: 0.03, hold: 0.5, wobble: { rate: 24, depth: 22 } }),
    },
  },
  drop: {
    B: {
      gain: 1.76,
      make: ({ ring }) => {
        ring(587, 0.09, { partials: WOOD, attack: 0.005 });
        ring(440, 0.12, { at: 0.08, partials: WOOD, attack: 0.005 });
      },
    },
    C: {
      gain: 1.23,
      make: ({ tone, noise }) => {
        tone([1050, 1250, 900], 0.17, { volume: 0.12, attack: 0.03, hold: 0.5, wobble: { rate: 38, depth: 70 } });
        tone([260, 130], 0.13, { at: 0.18, volume: 0.35 });
        noise(600, 0.08, { at: 0.18, volume: 0.35 });
      },
    },
  },
  home: {
    B: {
      gain: 0.74,
      make: ({ tone }) => [[0, 0.1], [0.15, 0.26]].forEach(([at, seconds]) => tone([415, 466, 440], seconds, { at, type: 'square', cutoff: 1800, volume: 0.12, hold: 0.7 })),
    },
    C: {
      gain: 0.51,
      make: ({ tone, noise }) => {
        tone([420, 1250], 0.36, { type: 'sine', attack: 0.03, hold: 0.8, wobble: { rate: 9, depth: 18 } });
        noise(1800, 0.05, { at: 0.4, volume: 0.45 });
        tone([420, 210], 0.12, { at: 0.4, volume: 0.25 });
      },
    },
  },
  barrier: {
    B: {
      gain: 0.92,
      make: ({ tone }) => {
        tone([260, 520, 440], 0.75, { hold: 0.2, wobble: { rate: 17, depth: 85 } });
        tone([520, 1040, 880], 0.5, { type: 'sine', volume: 0.08, wobble: { rate: 17, depth: 150 } });
      },
    },
    C: {
      gain: 0.77,
      make: ({ tone, ring }) => {
        tone([165, 330], 0.5, { type: 'sawtooth', cutoff: [900, 1700], volume: 0.14, attack: 0.04, hold: 0.85 });
        ring(1319, 0.4, { at: 0.52 });
      },
    },
  },
  leave: {
    B: {
      gain: 1.12,
      make: ({ ring }) => [0, 1, 2, 3, 4, 5, 6, 7].forEach((step) => ring(step % 2 ? 784 : 1047, 0.3, { at: step * 0.17, partials: [[1, 1], [3, 0.2]], volume: 0.2 * 0.86 ** step })),
    },
    C: {
      gain: 1.23,
      make: ({ tone, noise }) => {
        [0, 0.13, 0.25, 0.36, 0.46, 0.55, 0.63, 0.7].forEach((at) => {
          tone([210, 120], 0.08, { at, type: 'sawtooth', cutoff: 1300, volume: 0.2 });
          noise(900, 0.05, { at, volume: 0.2 });
        });
        tone([330, 700, 470, 880, 560], 0.95, { at: 0.75, type: 'sawtooth', cutoff: [900, 2000, 900], volume: 0.11, attack: 0.05, hold: 0.4 });
      },
    },
  },
  win: {
    B: {
      gain: 0.61,
      make: ({ ring }) => {
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((pitch, index) => ring(pitch, 0.45, { at: index * 0.13, partials: [[1, 1], [3, 0.25], [4, 0.1]] }));
        [1047, 1319, 1568].forEach((pitch) => ring(pitch, 0.85, { at: 0.95, volume: 0.12, partials: [[1, 1], [3, 0.2]] }));
      },
    },
    C: {
      gain: 0.5,
      make: ({ tone, noise }) => {
        tone([300, 1400], 0.55, { type: 'sine', attack: 0.04, hold: 0.85, wobble: { rate: 11, depth: 25 } });
        noise([2200, 700], 0.14, { at: 0.6, volume: 0.6 });
        tone([420, 160], 0.14, { at: 0.6, volume: 0.35 });
        [0.78, 0.9, 1, 1.09, 1.19, 1.31, 1.45, 1.6].forEach((at, index) => {
          noise(1300 + (index % 3) * 350, 0.07, { at, volume: 0.4, attack: 0.005 });
          tone(784 * 1.122 ** (index % 4), 0.09, { at, volume: 0.09 });
        });
      },
    },
  },
  sticker: {
    B: {
      gain: 0.92,
      make: ({ tone, noise }) => {
        noise([900, 3600], 0.28, { q: 2, volume: 0.4, attack: 0.1, hold: 0.8 });
        noise(800, 0.07, { at: 0.36, volume: 0.6 });
        tone([380, 190], 0.12, { at: 0.36, volume: 0.35 });
      },
    },
    C: {
      gain: 0.79,
      make: ({ tone }) => tone([230, 390, 330, 210], 0.75, { type: 'sawtooth', cutoff: [350, 1900, 1500, 350], attack: 0.06, hold: 0.6, wobble: { rate: 6, depth: 6 } }),
    },
  },
  cow: {
    B: {
      gain: 0.85,
      make: ({ tone }) => [[0, 0.28], [0.36, 0.46]].forEach(([at, seconds]) => tone([270, 340, 250], seconds, { at, type: 'sawtooth', cutoff: [400, 1500, 600], attack: 0.04, hold: 0.5 })),
    },
    C: {
      gain: 1.01,
      make: ({ ring }) => [[0, 562], [0.2, 562], [0.45, 500]].forEach(([at, pitch]) => ring(pitch, 0.28, { at, type: 'triangle', partials: COWBELL, attack: 0.005 })),
    },
  },
  duck: {
    B: {
      gain: 0.59,
      make: ({ tone }) => [[0, 0.17], [0.23, 0.26]].forEach(([at, seconds]) => tone([850, 1450, 900], seconds, { at, attack: 0.02, hold: 0.5, wobble: { rate: 45, depth: 40 } })),
    },
    C: {
      gain: 0.85,
      make: ({ tone, noise }) => {
        noise([2400, 700], 0.38, { volume: 0.4, attack: 0.03 });
        [[520, 0.24], [700, 0.36], [460, 0.47], [820, 0.57]].forEach(([pitch, at]) => tone([pitch, pitch * 1.8], 0.09, { at, type: 'sine', hold: 0.4 }));
      },
    },
  },
  bell: {
    B: { gain: 0.77, make: ({ ring }) => ring(1319, 0.95, { partials: [[1, 1], [2, 0.4], [3.01, 0.15]] }) },
    C: {
      gain: 0.72,
      make: ({ tone }) => {
        tone([200, 420, 410, 180], 0.55, { type: 'sawtooth', cutoff: [700, 1800, 700], attack: 0.03, hold: 0.7 });
        tone([400, 840, 820, 360], 0.55, { volume: 0.08, attack: 0.03, hold: 0.7 });
      },
    },
  },
};

/** The versions to choose from: A is the one in the game. */
export const VERSIONS = ['A', 'B', 'C'];

/** The recipe name of one version of a sound. */
export const versionName = (sound, version) => `${sound}-${version}`;

/** Every version of every sound, ready for `createSounds`. */
export const VERSION_RECIPES = Object.fromEntries(SOUNDS.flatMap((sound) => VERSIONS.map((version) => [
  versionName(sound, version),
  version === 'A' ? RECIPES[sound] : VARIANTS[sound][version],
])));
