import { SOUNDS, createSounds } from '../site/sounds.js';
import { VERSIONS, VERSION_RECIPES, versionName } from './sound-variants.js';

const CHOICES_KEY = 'top-parking-sound-trial';
const NONE = 'Nessuno';
const OPTIONS = [...VERSIONS, NONE];
const TEXTS = {
  pick: ['Mezzo preso', 'Quando prendi un mezzo.'],
  drop: ['Mezzo lasciato', 'Quando lasci un mezzo.'],
  home: ['Mezzo al suo posto', 'Quando un mezzo arriva dove deve stare.'],
  barrier: ['Sbarra che si alza', "Quando l'uscita si apre."],
  leave: ['Ambulanza che parte', "Quando l'ambulanza esce dal parcheggio."],
  win: ['Livello finito', 'Quando finisci il livello.'],
  sticker: ['Figurina vinta', "Quando vinci una figurina dell'album."],
  cow: ['Mucca', 'Quando prendi la mucca.'],
  duck: ['Papera', 'Quando prendi la vasca con la papera.'],
  bell: ['Campanello', 'Quando prendi la bici.'],
};
const LEVEL = [
  ['pick', 0], ['drop', 800], ['pick', 1700], ['drop', 2500], ['home', 2750],
  ['barrier', 3700], ['leave', 4800], ['win', 6700], ['sticker', 8700],
];
const LEVEL_END = 9800;

const find = (selector) => document.querySelector(selector);
const sounds = createSounds({ createContext: () => new AudioContext(), isOn: true, recipes: VERSION_RECIPES });
let timers = [];

function readChoices() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(CHOICES_KEY));
  } catch {
    saved = null;
  }
  return Object.fromEntries(SOUNDS.map((sound) => [sound, OPTIONS.includes(saved?.[sound]) ? saved[sound] : 'A']));
}

const choices = readChoices();

function saveChoices() {
  try {
    localStorage.setItem(CHOICES_KEY, JSON.stringify(choices));
  } catch {
    return;
  }
}

function soundHtml(sound) {
  const [title, moment] = TEXTS[sound];
  const buttons = VERSIONS.map((version) => `<button type="button" data-sound="${sound}" data-version="${version}" aria-label="Ascolta ${title} ${version}">▶ ${version}</button>`).join('');
  const options = OPTIONS.map((option) => `<label><input type="radio" name="${sound}" value="${option}"${choices[sound] === option ? ' checked' : ''}>${option}</label>`).join('');
  return `<section class="sound"><h2>${title}</h2><p>${moment}</p><div class="listen">${buttons}</div><fieldset><legend>Scelgo</legend><div class="options">${options}</div></fieldset></section>`;
}

const summaryText = () => `Suoni Top Parking: ${SOUNDS.map((sound) => `${TEXTS[sound][0]} ${choices[sound]}`).join(', ')}`;

function stopLevel() {
  timers.forEach(clearTimeout);
  timers = [];
  find('#now').textContent = '';
}

function playStep(sound) {
  const choice = choices[sound];
  find('#now').textContent = `${TEXTS[sound][0]}: ${choice}`;
  if (choice !== NONE) sounds.play(versionName(sound, choice));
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

find('#sounds').innerHTML = SOUNDS.map(soundHtml).join('');
document.addEventListener('click', sounds.unlock, true);
find('#try-level').addEventListener('click', playLevel);
find('#copy').addEventListener('click', copyChoices);
find('#sounds').addEventListener('click', ({ target }) => {
  const button = target.closest('button');
  if (!button) return;
  stopLevel();
  sounds.play(versionName(button.dataset.sound, button.dataset.version));
});
find('#sounds').addEventListener('change', ({ target }) => {
  choices[target.name] = target.value;
  saveChoices();
  if (!find('#summary').hidden) find('#summary').value = summaryText();
  find('#copy-result').textContent = '';
});
