export const INK = '#23264d';

export const NAMES = {
  ambulance: 'Ambulanza',
  bus: 'Autobus',
  fire: 'Camion dei pompieri',
  gelato: 'Furgone dei gelati',
  bike: 'Bicicletta',
  scooter: 'Monopattino',
  cart: 'Carrello',
  cow: 'Mucca',
  car: 'Auto blu',
  carGreen: 'Auto verde',
  teacher: 'Auto della maestra',
  taxi: 'Taxi',
  tub: 'Vasca con la papera',
  sofa: 'Divano con il gatto',
  dino: 'Dinosauro gonfiabile',
  hotdog: 'Hot dog gigante',
  banana: 'Banana gigante',
  penguin: 'Pinguino con la valigia',
};

/** What each vehicle says in its bubble when it is picked up. */
export const VOICES = {
  ambulance: 'Nino nino!',
  bus: 'Tutti a bordo!',
  fire: 'Uèèè uèèè!',
  gelato: 'Gelati!',
  bike: 'Drin drin!',
  scooter: 'Permesso!',
  cart: 'Largo alla spesa!',
  cow: 'Muuu!',
  car: 'Beep beep!',
  carGreen: 'Pop pop!',
  teacher: 'Buongiorno!',
  taxi: 'Beep beep!',
  tub: 'Qua qua!',
  sofa: 'Ron ron…',
  dino: 'Roaaar!',
  hotdog: 'Che fame!',
  banana: 'Bananaaa!',
  penguin: 'Che caldo!',
};

/** Where a vehicle has to go, for those that have a place to reach. */
export const TARGETS = {
  ambulance: 'deve uscire dalla sbarra',
  bus: 'deve andare alla fermata',
  fire: 'deve andare agli idranti',
  gelato: 'deve andare agli ombrelloni',
  bike: 'deve andare alla rastrelliera',
  scooter: 'deve andare al posto dei monopattini',
  cart: 'deve andare al posto dei carrelli',
  cow: 'deve andare sul prato',
};

const PAINT = { ambulance: '#ffffff', bus: '#ff8a3d', fire: '#e8483f', gelato: '#ffb3d1', car: '#4f9be8', carGreen: '#7fce5c', teacher: '#ff6b6b', taxi: '#ffb52e', mint: '#5fcfa4' };

const wheels = (height) => [28, height - 48].map((y) => `<rect x="7" y="${y}" width="86" height="24" rx="8" fill="${INK}"/>`).join('');
const lights = (height) => `<g stroke="${INK}" stroke-width="3"><ellipse cx="28" cy="14" rx="9" ry="6" fill="#fff6c2"/><ellipse cx="72" cy="14" rx="9" ry="6" fill="#fff6c2"/></g><rect x="20" y="${height - 14}" width="16" height="6" rx="3" fill="#d93a4a"/><rect x="64" y="${height - 14}" width="16" height="6" rx="3" fill="#d93a4a"/>`;
const glass = (d) => `<path d="${d}" fill="#c4ecff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;

function drawRoof(kind, height) {
  const middle = height / 2;
  if (kind === 'bus') return `<rect x="24" y="62" width="52" height="${height - 90}" rx="8" fill="#ffb27d"/>${[80, 140, 200].map((y) => `<rect x="34" y="${y}" width="32" height="34" rx="6" fill="#fff" stroke="${INK}" stroke-width="4"/>`).join('')}`;
  if (kind === 'fire') return `<rect x="22" y="58" width="20" height="14" rx="5" fill="#6fd0ff" stroke="${INK}" stroke-width="3"/><rect x="58" y="58" width="20" height="14" rx="5" fill="#6fd0ff" stroke="${INK}" stroke-width="3"/><g stroke="${INK}" stroke-width="5" stroke-linecap="round"><path d="M34 88V270M66 88V270" stroke="#fff" stroke-width="13"/><path d="M34 88V270M66 88V270"/>${[104, 134, 164, 194, 224, 254].map((y) => `<path d="M34 ${y}H66"/>`).join('')}</g>`;
  const rear = glass(`M26 ${height - 44}H74L70 ${height - 28}H30Z`);
  const beacon = kind === 'ambulance' ? `<g stroke="${INK}" stroke-width="3"><rect x="26" y="74" width="20" height="12" rx="5" fill="#4f9be8"/><rect x="54" y="74" width="20" height="12" rx="5" fill="#4f9be8"/></g>` : '';
  const cabin = `<rect x="24" y="74" width="52" height="${height - 122}" rx="10" fill="#fff" fill-opacity=".35"/>`;
  const sign = {
    taxi: `<rect x="20" y="${middle - 1}" width="60" height="26" rx="7" fill="#fff" stroke="${INK}" stroke-width="4"/><text x="50" y="${middle + 18}" font-size="18" text-anchor="middle" fill="${INK}">TAXI</text>`,
    ambulance: `<path d="M43 ${middle - 12}h14v15h15v14h-15v15h-14v-15h-15v-14h15z" fill="#4f9be8" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
    teacher: `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><circle cx="50" cy="${middle + 13}" r="25" fill="#fff"/><path d="M50 ${middle + 8}c-7-6-17-2-16 8 1 9 9 16 16 12 7 4 15-3 16-12 1-10-9-14-16-8z" fill="#e8483f"/><path d="M50 ${middle + 7}q0-6 3-9" fill="none"/><path d="M54 ${middle + 1}q8-7 12-1q-6 5-12 1z" fill="#6fd08a" stroke-width="3"/></g>`,
    gelato: `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M36 ${middle + 8}h28l-14 40z" fill="#f2b266"/><circle cx="39" cy="${middle + 2}" r="12" fill="#fff6c2"/><circle cx="61" cy="${middle + 2}" r="12" fill="#8fe0c0"/><circle cx="50" cy="${middle - 11}" r="13" fill="#a4643c"/></g>`,
    mint: `<g stroke="${INK}" stroke-width="4"><rect x="28" y="${middle - 14}" width="44" height="54" rx="6" fill="#9a6a43"/><circle cx="41" cy="${middle + 2}" r="9" fill="#ff8fb0"/><circle cx="60" cy="${middle + 10}" r="9" fill="#ffe14d"/><circle cx="43" cy="${middle + 25}" r="9" fill="#fff"/></g>`,
  }[kind] ?? '';
  return cabin + beacon + sign + rear;
}

const RAINBOW = ['#ff9f45', '#ffe14d', '#6fd08a', '#5aa9f0', '#a77be0'];
const drawRainbow = (height) => `${RAINBOW.map((color, i) => `<path d="M12 ${38 + i * 31}H88V${height - 32}a25 25 0 0 1-25 25H37a25 25 0 0 1-25-25z" fill="${color}"/>`).join('')}<rect x="12" y="7" width="76" height="${height - 14}" rx="25" fill="none" stroke="${INK}" stroke-width="5"/>`;

function drawMotorVehicle(kind, length) {
  const height = length * 100;
  return `${wheels(height)}<rect x="12" y="7" width="76" height="${height - 14}" rx="${kind === 'bus' || kind === 'fire' ? 15 : 25}" fill="${PAINT[kind]}" stroke="${INK}" stroke-width="5"/>${kind === 'teacher' ? drawRainbow(height) : ''}${lights(height)}${glass('M22 54Q50 28 78 54L73 70H27Z')}${drawRoof(kind, height)}`;
}

const line = `stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`;
const PROPS = {
  scooter: `<g ${line}><rect x="43" y="3" width="14" height="20" rx="7" fill="${INK}"/><rect x="43" y="80" width="14" height="17" rx="7" fill="${INK}"/><path d="M50 14V30" stroke="#5fcfa4" stroke-width="8"/><rect x="36" y="32" width="28" height="56" rx="10" fill="#5fcfa4"/><path d="M22 21H78" stroke-width="9"/><path d="M34 60L25 25M66 60L75 25" stroke-width="13"/><path d="M34 60L25 25M66 60L75 25" stroke="#c98a5a" stroke-width="6"/><path d="M34 70L17 86" stroke-width="16"/><path d="M34 70L17 86" stroke="#ffe14d" stroke-width="8"/><rect x="27" y="50" width="46" height="26" rx="13" fill="#a77be0"/><circle cx="50" cy="58" r="17" fill="#e8483f"/><path d="M50 43v30" stroke="#fff" stroke-width="6"/></g>`,
  cart: `<g ${line}><path d="M25 14v8M75 14v8M21 74v8M79 74v8" stroke-width="11"/><path d="M29 10H71L79 78H21Z" fill="#dfe5f2"/><path d="M43 12L40 76M57 12L60 76M27 32H73M24 54H76" stroke="#8d97b5" stroke-width="3"/><path d="M34 62L52 22" stroke-width="19"/><path d="M34 62L52 22" stroke="#e9a94f" stroke-width="10"/><path d="M41 53l6 3M46 41l6 3M50 31l6 3" stroke="#a8672a" stroke-width="3"/><circle cx="62" cy="58" r="13" fill="#7fce5c"/><path d="M62 65V52M62 59l-6-4M62 59l6-4" stroke="#2e7f3f" stroke-width="3"/><circle cx="66" cy="31" r="8" fill="#ff9a3d"/><path d="M24 78L20 91M76 78L80 91"/><path d="M18 91H82" stroke-width="13"/><path d="M18 91H82" stroke="#e8483f" stroke-width="5"/></g>`,
  penguin: `<g ${line}><ellipse cx="32" cy="90" rx="11" ry="6" fill="#ff8a3d"/><ellipse cx="54" cy="90" rx="11" ry="6" fill="#ff8a3d"/><path d="M19 46Q5 58 12 74" fill="none" stroke-width="10"/><path d="M66 46L79 58" stroke-width="10"/><rect x="16" y="9" width="54" height="80" rx="27" fill="#3b4270"/><path d="M43 34c-9-14-21-5-18 6 2 6 1 8-1 16-3 14 5 28 19 28s22-14 19-28c-2-8-3-10-1-16 3-11-9-20-18-6z" fill="#fff" stroke-width="4"/><path d="M34 36v2M52 36v2" stroke-width="6"/><path d="M36 45h14l-7 10z" fill="#ff8a3d" stroke-width="4"/><path d="M75 60v-8h11v8" fill="none"/><rect x="68" y="60" width="26" height="29" rx="5" fill="#c9824a"/><path d="M76 60v29M86 60v29" stroke-width="3"/></g>`,
  sofa: `<g transform="translate(0 200) rotate(-90)" ${line}><rect x="14" y="8" width="172" height="84" rx="16" fill="#7a5bc7"/><rect x="28" y="36" width="72" height="52" rx="9" fill="#c39bf0"/><rect x="100" y="36" width="72" height="52" rx="9" fill="#c39bf0"/><path d="M64 21v1M100 21v1M136 21v1" stroke-width="7"/><rect x="7" y="20" width="24" height="74" rx="12" fill="#a77be0"/><rect x="169" y="20" width="24" height="74" rx="12" fill="#a77be0"/><path d="M146 70Q170 72 160 48" fill="none" stroke-width="18"/><path d="M146 70Q170 72 160 48" fill="none" stroke="#ff9a4d" stroke-width="9"/><rect x="66" y="40" width="88" height="44" rx="22" fill="#ff9a4d"/><path d="M106 42v13M121 42v15M136 44v12" stroke="#b9551f" stroke-width="6"/><path d="M42 46L40 20L58 32H72L90 20L88 46z" fill="#ff9a4d"/><rect x="38" y="30" width="54" height="48" rx="23" fill="#ff9a4d"/><path d="M65 33v8M56 34v5M74 34v5" stroke="#b9551f"/><ellipse cx="65" cy="65" rx="15" ry="10" fill="#fff" stroke="none"/><path d="M47 52q5 5 10 0M73 52q5 5 10 0M59 67q3 4 6 0q3 4 6 0" fill="none" stroke-width="4"/><path d="M61 59h8l-4 5z" fill="#ff8fb0" stroke-width="3"/><path d="M34 60l11 2M34 71l11-3M96 60l-11 2M96 71l-11-3" stroke-width="3"/></g>`,
  banana: `<g ${line}><path d="M28 16l17-5 7 27Q112 150 54 256l-9 32-20-3 1-30Q36 150 27 46z" fill="#ffd93d"/><path d="M42 42Q84 150 39 258" fill="none" stroke="#d99a1f"/><path d="M28 16l17-5 4 16-20 5zM25 285l1-14 23 3-4 14z" fill="#8a5a3c"/><path d="M71 118v14M73 150v9M46 196v12" stroke="#a4643c"/></g>`,
  dino: `<g ${line}><path d="M33 138Q36 176 50 194Q64 176 67 138z" fill="#5fcfa4"/><g fill="#3fae85"><ellipse cx="21" cy="84" rx="12" ry="9" transform="rotate(-25 21 84)"/><ellipse cx="79" cy="84" rx="12" ry="9" transform="rotate(25 79 84)"/><ellipse cx="21" cy="134" rx="13" ry="10" transform="rotate(25 21 134)"/><ellipse cx="79" cy="134" rx="13" ry="10" transform="rotate(-25 79 134)"/></g><ellipse cx="50" cy="110" rx="31" ry="45" fill="#7fe0b8"/><path d="M29 34q0-26 21-26t21 26q3 36-21 36t-21-36z" fill="#7fe0b8"/><path d="M45 16v1M55 16v1" stroke-width="5"/><g fill="#fff" stroke-width="4"><circle cx="33" cy="36" r="9"/><circle cx="67" cy="36" r="9"/></g><path d="M34 34v1M66 34v1" stroke-width="7"/><path d="M50 50l10 18H40zM50 74l12 20H38zM50 100l12 20H38zM50 126l10 18H40zM50 150l7 14H43z" fill="#ff8a3d" stroke-width="4"/></g>`,
  bike: `<g ${line}><rect x="44" y="5" width="12" height="32" rx="6" fill="${INK}"/><rect x="44" y="63" width="12" height="32" rx="6" fill="${INK}"/><path d="M50 30V72" stroke="#e8483f" stroke-width="9"/><path d="M24 34Q50 20 76 34" fill="none" stroke-width="8"/><path d="M33 58L25 36M67 58L75 36" stroke="#ffb98a" stroke-width="10"/><rect x="29" y="46" width="42" height="30" rx="14" fill="#4f9be8"/><ellipse cx="50" cy="51" rx="18" ry="20" fill="#ffe14d"/><path d="M42 38v26M50 34v33M58 38v26" stroke-width="4"/></g>`,
  cow: `<g ${line}><path d="M50 88q14 4 10 10" fill="none"/><rect x="21" y="30" width="58" height="60" rx="25" fill="#fff"/><path d="M24 50q18-6 17 9t-18 12zM77 58q-19 0-15 13t9 13q8-8 6-26z" fill="${INK}" stroke="none"/><path d="M33 20q-14-2-13-14M67 20q14-2 13-14" fill="none" stroke="#f2c48b" stroke-width="7"/><ellipse cx="24" cy="29" rx="10" ry="6" fill="#ffb3c6"/><ellipse cx="76" cy="29" rx="10" ry="6" fill="#ffb3c6"/><rect x="32" y="10" width="36" height="38" rx="15" fill="#fff"/><ellipse cx="50" cy="15" rx="17" ry="10" fill="#ffb3c6"/><path d="M44 14v2M56 14v2M41 32v2M59 32v2" stroke-width="6"/></g>`,
  tub: `<g ${line}><rect x="12" y="8" width="76" height="184" rx="36" fill="#fff"/><rect x="24" y="21" width="52" height="158" rx="25" fill="#7fd4f5"/><path d="M42 8v12M58 8v12" stroke="#9aa3bd" stroke-width="9"/><g fill="#fff" stroke-width="4"><circle cx="38" cy="48" r="9"/><circle cx="58" cy="42" r="12"/><circle cx="40" cy="156" r="12"/><circle cx="60" cy="160" r="9"/><circle cx="62" cy="142" r="7"/></g><path d="M50 128l-9 9h18z" fill="#ffe14d"/><ellipse cx="50" cy="108" rx="19" ry="24" fill="#ffe14d"/><path d="M42 72l8-14 8 14z" fill="#ff8a3d"/><circle cx="50" cy="83" r="15" fill="#ffe14d"/><path d="M44 80v1M56 80v1" stroke-width="6"/><path d="M37 104q-3 10 4 18M63 104q3 10-4 18" fill="none" stroke-width="4"/></g>`,
  hotdog: `<g ${line}><rect x="13" y="24" width="74" height="252" rx="34" fill="#f2b266"/><rect x="30" y="7" width="40" height="286" rx="20" fill="#d9503f"/><path d="M50 36${Array.from({ length: 11 }, (_, i) => `q${i % 2 ? -22 : 22} 10 0 21`).join('')}" fill="none" stroke="#ffe14d" stroke-width="9"/><path d="M21 70v26M21 150v26M21 220v20M79 90v26M79 180v26" stroke="#fff3d6" stroke-width="5"/></g>`,
};

/** Drawing of a vehicle seen from above, one cell every 100 units; `mint` is a parked car used only as decoration. */
export function drawPiece(kind, length, axis) {
  const turn = axis === 'h' ? ` transform="translate(${length * 100} 0) rotate(90)"` : '';
  return `<g${turn}>${PROPS[kind] ?? drawMotorVehicle(kind, length)}</g>`;
}

/** Tick shown on a vehicle that is in its place. */
export const drawCheck = () => `<g class="check"><circle cx="82" cy="18" r="16" fill="#2e9e57" stroke="${INK}" stroke-width="4"/><path d="M74 18l6 6 10-11" fill="none" stroke="#fff" stroke-width="5"/></g>`;
