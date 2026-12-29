import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['reference/', '.superpowers/', 'mockup/'] },
  js.configs.recommended,
  { files: ['site/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['test/**/*.js', 'tools/**/*.{js,mjs}', 'integrazione/**/*.mjs', 'eslint.config.js'], languageOptions: { globals: globals.node } },
  {
    files: ['rules', 'search', 'attempt', 'levels', 'awards', 'save'].map((name) => `site/${name}.js`),
    rules: {
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'Date'],
      'no-restricted-properties': ['error', { object: 'Math', property: 'random' }],
    },
  },
];
