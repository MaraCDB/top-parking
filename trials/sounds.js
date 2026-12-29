import { RECIPES, createSounds } from '../site/sounds.js';
import { BELLS, BELL_GROUPS, BELL_RECIPES, bellName } from './bells.js';

const CHOICE_KEY = 'top-parking-bell-trial';
const NONE = 'Nessuno';
const OPTIONS = [...Object.keys(BELLS), NONE];
const CHOSEN = {
  pick: ['Mezzo preso', 'A'],
  drop: ['Mezzo lasciato', 'B'],
  home: ['Mezzo al suo posto', 'C'],
  barrier: ['Sbarra che si alza', 'B'],
  leave: ['Ambulanza che parte', 'B'],
  win: ['Livello finito', 'B'],
  sticker: ['Figurina vinta', 'B'],
  cow: ['Mucca', 'C'],
  duck: ['Papera', 'B'],
};
const LEVEL = [
  ['pick', 0], ['drop', 800], ['bell', 1700], ['drop', 3300], ['home', 3550],
  ['barrier', 4500], ['leave', 5600], ['win', 7500], ['sticker', 9500],
];
const LEVEL_END = 10600;

const find = (selector) => document.querySelector(selector);
const sounds = createSounds({ createContext: () => new AudioContext(), isOn: true, recipes: { ...RECIPES, ...BELL_RECIPES } });
let timers = [];

function readChoice() {
  try {
    const saved = localStorage.getItem(CHOICE_KEY);
    return OPTIONS.includes(saved) ? saved : null;
  } catch {
    return null;
  }
}

let choice = readChoice();

function saveChoice() {
  try {
    localStorage.setItem(CHOICE_KEY, choice);
  } catch {
    return;
  }
}

const listenHtml = (name, label, text) => `<button type="button" data-sound="${name}" aria-label="Ascolta ${label}">▶ ${text}</button>`;
const bellHtml = ([version, { title }]) => listenHtml(bellName(version), `${version}, ${title}`, `${version} ${title}`);
const groupHtml = ([title, versions]) => `<h3>${title}</h3>${versions.map((version) => bellHtml([version, BELLS[version]])).join('')}`;
const optionHtml = (option) => `<label><input type="radio" name="bell" value="${option}"${choice === option ? ' checked' : ''}>${option}</label>`;
const chosenHtml = ([sound, [title, version]]) => `<li>${title} ${listenHtml(sound, title, version)}</li>`;

const summaryText = () => `Suoni Top Parking: ${[...Object.values(CHOSEN), ['Campanello', choice ?? 'da scegliere']].map((parts) => parts.join(' ')).join(', ')}`;

function stopLevel() {
  timers.forEach(clearTimeout);
  timers = [];
  find('#now').textContent = '';
}

function playStep(step) {
  const isBell = step === 'bell' && choice in BELLS;
  const sound = step === 'bell' ? 'pick' : step;
  find('#now').textContent = isBell ? `Campanello: ${choice}` : CHOSEN[sound].join(': ');
  sounds.play(isBell ? bellName(choice) : sound);
}

function playLevel() {
  stopLevel();
  const [[firstSound], ...others] = LEVEL;
  playStep(firstSound);
  timers = [...others.map(([sound, time]) => setTimeout(playStep, time, sound)), setTimeout(stopLevel, LEVEL_END)];
}

async function copyText(field) {
  try {
    await navigator.clipboard.writeText(field.value);
    return true;
  } catch {
    field.select();
    return document.execCommand('copy');
  }
}

async function copyChoices() {
  const field = find('#summary');
  field.value = summaryText();
  field.hidden = false;
  field.focus();
  field.select();
  const isCopied = await copyText(field);
  find('#copy-result').textContent = isCopied ? 'Copiato! Ora incollalo nella chat.' : 'Non riesco a copiare: copia tu il testo qui sotto.';
}

find('#bells').innerHTML = BELL_GROUPS.map(groupHtml).join('');
find('#options').innerHTML = OPTIONS.map(optionHtml).join('');
find('#chosen').innerHTML = Object.entries(CHOSEN).map(chosenHtml).join('');
document.addEventListener('click', sounds.unlock, true);
find('#try-level').addEventListener('click', playLevel);
find('#copy').addEventListener('click', copyChoices);
document.addEventListener('click', ({ target }) => {
  const button = target.closest('[data-sound]');
  if (!button) return;
  stopLevel();
  sounds.play(button.dataset.sound);
});
find('#options').addEventListener('change', ({ target }) => {
  choice = target.value;
  saveChoice();
  if (!find('#summary').hidden) find('#summary').value = summaryText();
  find('#copy-result').textContent = '';
});
