const INK = '#23264d';
const PAINT = { car: '#4f9be8', taxi: '#ffb52e', van: '#ffffff', mint: '#5fcfa4', plum: '#a77be0', bus: '#ff8a3d', fire: '#e8483f', star: '#ffe14d' };
export const NAMES = { car: 'Utilitaria', taxi: 'Taxi', van: 'Ambulanza', mint: 'Giardiniera', plum: 'Furgoncino', bus: 'Autobus', fire: 'Pompieri', star: 'Auto con la stella' };

const starPath = Array.from({ length: 10 }, (_, i) => {
  const angle = (i * Math.PI) / 5 - Math.PI / 2;
  const radius = i % 2 ? 9 : 20;
  return `${(Math.cos(angle) * radius).toFixed(1)},${(Math.sin(angle) * radius).toFixed(1)}`;
}).join(' ');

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
    plum: `<g stroke="${INK}" stroke-width="4"><rect x="28" y="${middle - 12}" width="44" height="50" rx="5" fill="#f2c48b"/><path d="M50 ${middle - 12}v50M28 ${middle + 13}h44"/></g>`,
    star: `<g transform="translate(50 ${middle + 12})"><circle r="25" fill="#fff" stroke="${INK}" stroke-width="4"/><polygon points="${starPath}" fill="#ff6b6b" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>`,
  }[kind === 'van' ? 'ambulance' : kind] ?? '';
  return cabin + beacon + sign + rear;
}

const RAINBOW = ['#ff9f45', '#ffe14d', '#6fd08a', '#5aa9f0', '#a77be0'];
const drawRainbow = (height) => `${RAINBOW.map((color, i) => `<path d="M12 ${38 + i * 31}H88V${height - 32}a25 25 0 0 1-25 25H37a25 25 0 0 1-25-25z" fill="${color}"/>`).join('')}<rect x="12" y="7" width="76" height="${height - 14}" rx="25" fill="none" stroke="${INK}" stroke-width="5"/>`;

export function drawVehicle(kind, length, axis) {
  const height = length * 100;
  const turn = axis === 'h' ? `transform="translate(${height} 0) rotate(90)"` : '';
  return `<g ${turn}>${wheels(height)}<rect x="12" y="7" width="76" height="${height - 14}" rx="${kind === 'bus' || kind === 'fire' ? 15 : 25}" fill="${PAINT[kind]}" stroke="${INK}" stroke-width="5"/>${kind === 'teacher' ? drawRainbow(height) : ''}${lights(height)}${glass('M22 54Q50 28 78 54L73 70H27Z')}${drawRoof(kind, height)}</g>`;
}

export function drawLetterCar(letter, color) {
  return `<rect x="14" y="20" width="72" height="16" rx="6" fill="${INK}"/><rect x="14" y="66" width="72" height="16" rx="6" fill="${INK}"/><rect x="19" y="8" width="62" height="84" rx="21" fill="${color}" stroke="${INK}" stroke-width="5"/>${glass('M28 32Q50 14 72 32L68 40H32Z')}<rect x="28" y="44" width="44" height="40" rx="10" fill="#fff" stroke="${INK}" stroke-width="4"/><text x="50" y="76" font-size="34" text-anchor="middle" fill="${INK}">${letter}</text>`;
}

function drawBush(x, y, scale, flower) {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-30 18a17 17 0 0 1-3-31a19 19 0 0 1 31-15a19 19 0 0 1 32 14a17 17 0 0 1-1 32a20 20 0 0 1-30 10a20 20 0 0 1-29-10z" fill="#4fae55" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M-17-5q7-9 14-1M6 9q8-8 15 0M-13 15q6-6 12 0" fill="none" stroke="#2e7f3f" stroke-width="5" stroke-linecap="round"/><circle cx="9" cy="-12" r="6" fill="${flower}" stroke="${INK}" stroke-width="3"/></g>`;
}

export function drawHedge(row, col) {
  const x = col * 100;
  const y = row * 100;
  return `<g><rect x="${x + 5}" y="${y + 5}" width="90" height="90" rx="20" fill="#c9a06b" stroke="${INK}" stroke-width="5"/>${drawBush(x + 50, y + 49, 1.15, '#ff8fb0')}</g>`;
}

export function drawGround(hasExit, fence) {
  const bushes = [];
  const { ground, side } = fence ?? { ground: '#8fd06f', side: '#2e7f3f' };
  const drawPost = (x, y, step, flower) => (fence ? `<g transform="translate(${x} ${y}) scale(.7)">${fence.post(step)}</g>` : drawBush(x, y, 0.72, flower));
  for (let step = 0; step <= 10; step += 1) {
    const place = -28 + step * 55.6;
    const flower = step % 2 ? '#ffe14d' : '#ff8fb0';
    bushes.push(drawPost(-28, place, step, flower), drawPost(528, place, step + 1, flower), drawPost(place, 528, step + 2, flower));
    if (!hasExit || place < 175 || place > 325) bushes.push(drawPost(place, -28, step, flower));
  }
  const bays = [];
  for (let row = 0; row <= 5; row += 1) for (let col = 0; col <= 5; col += 1) bays.push(`M${col * 100 - 11} ${row * 100}h22M${col * 100} ${row * 100 - 11}v22`);
  const road = hasExit ? `<rect x="196" y="-172" width="108" height="180" fill="#5d6685"/><path d="M196-172V-8M304-172V-8" stroke="${INK}" stroke-width="5"/><path d="M250-105v-42m-17 15l17-17 17 17" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>` : '';
  return `<rect x="-52" y="-52" width="604" height="604" rx="34" fill="${ground}" stroke="${INK}" stroke-width="5"/>${road}<clipPath id="lot"><rect x="-6" y="-6" width="512" height="512" rx="14"/></clipPath><rect x="-6" y="-6" width="512" height="512" rx="14" fill="#6b7596" stroke="${INK}" stroke-width="5"/>${hasExit ? '<rect x="199" y="-14" width="102" height="24" fill="#6b7596"/>' : ''}<path clip-path="url(#lot)" d="${bays.join('')}" stroke="#fff" stroke-opacity=".75" stroke-width="5" stroke-linecap="round"/><g class="solid" style="--side:${side}">${bushes.join('')}</g>`;
}

export function drawBarrier() {
  return `<g class="barrier"><g class="arm"><rect x="190" y="-37" width="122" height="18" rx="9" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M216-35l-9 14M242-35l-9 14M268-35l-9 14M294-35l-9 14" stroke="#e8483f" stroke-width="11"/></g><rect x="164" y="-52" width="34" height="48" rx="9" fill="#ffe14d" stroke="${INK}" stroke-width="5"/><circle cx="181" cy="-28" r="7" fill="${INK}"/></g>`;
}

Object.assign(PAINT, { ambulance: '#ffffff', teacher: '#ff6b6b', gelato: '#ffb3d1' });
Object.assign(NAMES, { ambulance: 'Ambulanza', bike: 'Bicicletta', cow: 'Mucca', tub: 'Vasca con la papera', hotdog: 'Hot dog gigante', fire: 'Camion dei pompieri', gelato: 'Furgone dei gelati', scooter: 'Monopattino', sofa: 'Divano con il gatto', banana: 'Banana gigante', dino: 'Dinosauro gonfiabile', penguin: 'Pinguino con la valigia', car: 'Auto', teacher: 'Auto della maestra' });

const line = `stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`;
const PROPS = {
  scooter: `<g ${line}><rect x="43" y="3" width="14" height="20" rx="7" fill="${INK}"/><rect x="43" y="80" width="14" height="17" rx="7" fill="${INK}"/><path d="M50 14V30" stroke="#5fcfa4" stroke-width="8"/><rect x="36" y="32" width="28" height="56" rx="10" fill="#5fcfa4"/><path d="M22 21H78" stroke-width="9"/><path d="M34 60L25 25M66 60L75 25" stroke-width="13"/><path d="M34 60L25 25M66 60L75 25" stroke="#c98a5a" stroke-width="6"/><path d="M34 70L17 86" stroke-width="16"/><path d="M34 70L17 86" stroke="#ffe14d" stroke-width="8"/><rect x="27" y="50" width="46" height="26" rx="13" fill="#a77be0"/><circle cx="50" cy="58" r="17" fill="#e8483f"/><path d="M50 43v30" stroke="#fff" stroke-width="6"/></g>`,
  penguin: `<g ${line}><ellipse cx="32" cy="90" rx="11" ry="6" fill="#ff8a3d"/><ellipse cx="54" cy="90" rx="11" ry="6" fill="#ff8a3d"/><path d="M19 46Q5 58 12 74" fill="none" stroke-width="10"/><path d="M66 46L79 58" stroke-width="10"/><rect x="16" y="9" width="54" height="80" rx="27" fill="#3b4270"/><path d="M43 34c-9-14-21-5-18 6 2 6 1 8-1 16-3 14 5 28 19 28s22-14 19-28c-2-8-3-10-1-16 3-11-9-20-18-6z" fill="#fff" stroke-width="4"/><path d="M34 36v2M52 36v2" stroke-width="6"/><path d="M36 45h14l-7 10z" fill="#ff8a3d" stroke-width="4"/><path d="M75 60v-8h11v8" fill="none"/><rect x="68" y="60" width="26" height="29" rx="5" fill="#c9824a"/><path d="M76 60v29M86 60v29" stroke-width="3"/></g>`,
  sofa: `<g transform="translate(0 200) rotate(-90)" ${line}><rect x="14" y="8" width="172" height="84" rx="16" fill="#7a5bc7"/><rect x="28" y="36" width="72" height="52" rx="9" fill="#c39bf0"/><rect x="100" y="36" width="72" height="52" rx="9" fill="#c39bf0"/><path d="M64 21v1M100 21v1M136 21v1" stroke-width="7"/><rect x="7" y="20" width="24" height="74" rx="12" fill="#a77be0"/><rect x="169" y="20" width="24" height="74" rx="12" fill="#a77be0"/><path d="M146 70Q170 72 160 48" fill="none" stroke-width="18"/><path d="M146 70Q170 72 160 48" fill="none" stroke="#ff9a4d" stroke-width="9"/><rect x="66" y="40" width="88" height="44" rx="22" fill="#ff9a4d"/><path d="M106 42v13M121 42v15M136 44v12" stroke="#b9551f" stroke-width="6"/><path d="M42 46L40 20L58 32H72L90 20L88 46z" fill="#ff9a4d"/><rect x="38" y="30" width="54" height="48" rx="23" fill="#ff9a4d"/><path d="M65 33v8M56 34v5M74 34v5" stroke="#b9551f"/><ellipse cx="65" cy="65" rx="15" ry="10" fill="#fff" stroke="none"/><path d="M47 52q5 5 10 0M73 52q5 5 10 0M59 67q3 4 6 0q3 4 6 0" fill="none" stroke-width="4"/><path d="M61 59h8l-4 5z" fill="#ff8fb0" stroke-width="3"/><path d="M34 60l11 2M34 71l11-3M96 60l-11 2M96 71l-11-3" stroke-width="3"/></g>`,
  banana: `<g ${line}><path d="M28 16l17-5 7 27Q112 150 54 256l-9 32-20-3 1-30Q36 150 27 46z" fill="#ffd93d"/><path d="M42 42Q84 150 39 258" fill="none" stroke="#d99a1f"/><path d="M28 16l17-5 4 16-20 5zM25 285l1-14 23 3-4 14z" fill="#8a5a3c"/><path d="M71 118v14M73 150v9M46 196v12" stroke="#a4643c"/></g>`,
  dino: `<g ${line}><path d="M33 138Q36 176 50 194Q64 176 67 138z" fill="#5fcfa4"/><g fill="#3fae85"><ellipse cx="21" cy="84" rx="12" ry="9" transform="rotate(-25 21 84)"/><ellipse cx="79" cy="84" rx="12" ry="9" transform="rotate(25 79 84)"/><ellipse cx="21" cy="134" rx="13" ry="10" transform="rotate(25 21 134)"/><ellipse cx="79" cy="134" rx="13" ry="10" transform="rotate(-25 79 134)"/></g><ellipse cx="50" cy="110" rx="31" ry="45" fill="#7fe0b8"/><path d="M29 34q0-26 21-26t21 26q3 36-21 36t-21-36z" fill="#7fe0b8"/><path d="M45 16v1M55 16v1" stroke-width="5"/><g fill="#fff" stroke-width="4"><circle cx="33" cy="36" r="9"/><circle cx="67" cy="36" r="9"/></g><path d="M34 34v1M66 34v1" stroke-width="7"/><path d="M50 50l10 18H40zM50 74l12 20H38zM50 100l12 20H38zM50 126l10 18H40zM50 150l7 14H43z" fill="#ff8a3d" stroke-width="4"/></g>`,
  bike: `<g ${line}><rect x="44" y="5" width="12" height="32" rx="6" fill="${INK}"/><rect x="44" y="63" width="12" height="32" rx="6" fill="${INK}"/><path d="M50 30V72" stroke="#e8483f" stroke-width="9"/><path d="M24 34Q50 20 76 34" fill="none" stroke-width="8"/><path d="M33 58L25 36M67 58L75 36" stroke="#ffb98a" stroke-width="10"/><rect x="29" y="46" width="42" height="30" rx="14" fill="#4f9be8"/><ellipse cx="50" cy="51" rx="18" ry="20" fill="#ffe14d"/><path d="M42 38v26M50 34v33M58 38v26" stroke-width="4"/></g>`,
  cow: `<g ${line}><path d="M50 88q14 4 10 10" fill="none"/><rect x="21" y="30" width="58" height="60" rx="25" fill="#fff"/><path d="M24 50q18-6 17 9t-18 12zM77 58q-19 0-15 13t9 13q8-8 6-26z" fill="${INK}" stroke="none"/><path d="M33 20q-14-2-13-14M67 20q14-2 13-14" fill="none" stroke="#f2c48b" stroke-width="7"/><ellipse cx="24" cy="29" rx="10" ry="6" fill="#ffb3c6"/><ellipse cx="76" cy="29" rx="10" ry="6" fill="#ffb3c6"/><rect x="32" y="10" width="36" height="38" rx="15" fill="#fff"/><ellipse cx="50" cy="15" rx="17" ry="10" fill="#ffb3c6"/><path d="M44 14v2M56 14v2M41 32v2M59 32v2" stroke-width="6"/></g>`,
  tub: `<g ${line}><rect x="12" y="8" width="76" height="184" rx="36" fill="#fff"/><rect x="24" y="21" width="52" height="158" rx="25" fill="#7fd4f5"/><path d="M42 8v12M58 8v12" stroke="#9aa3bd" stroke-width="9"/><g fill="#fff" stroke-width="4"><circle cx="38" cy="48" r="9"/><circle cx="58" cy="42" r="12"/><circle cx="40" cy="156" r="12"/><circle cx="60" cy="160" r="9"/><circle cx="62" cy="142" r="7"/></g><path d="M50 128l-9 9h18z" fill="#ffe14d"/><ellipse cx="50" cy="108" rx="19" ry="24" fill="#ffe14d"/><path d="M42 72l8-14 8 14z" fill="#ff8a3d"/><circle cx="50" cy="83" r="15" fill="#ffe14d"/><path d="M44 80v1M56 80v1" stroke-width="6"/><path d="M37 104q-3 10 4 18M63 104q3 10-4 18" fill="none" stroke-width="4"/></g>`,
  hotdog: `<g ${line}><rect x="13" y="24" width="74" height="252" rx="34" fill="#f2b266"/><rect x="30" y="7" width="40" height="286" rx="20" fill="#d9503f"/><path d="M50 36${Array.from({ length: 11 }, (_, i) => `q${i % 2 ? -22 : 22} 10 0 21`).join('')}" fill="none" stroke="#ffe14d" stroke-width="9"/><path d="M21 70v26M21 150v26M21 220v20M79 90v26M79 180v26" stroke="#fff3d6" stroke-width="5"/></g>`,
};


export function drawPiece(kind, length, axis) {
  const body = PROPS[kind] ?? drawVehicle(kind, length, 'v');
  const turn = axis === 'h' ? ` transform="translate(${length * 100} 0) rotate(90)"` : '';
  return `<g${turn}>${body}</g>`;
}

export function drawGoal({ kind, length, axis, goal: [row, col] }) {
  const [width, height] = axis === 'h' ? [length * 100, 100] : [100, length * 100];
  const area = (color, icon) => `<rect x="6" y="6" width="${width - 12}" height="${height - 12}" rx="16" fill="#4f5878" stroke="${color}" stroke-width="7" stroke-dasharray="20 12"/>${Array.from({ length }, (_, step) => `<g transform="translate(${axis === 'h' ? step * 100 : 0} ${axis === 'h' ? 0 : step * 100})">${icon}</g>`).join('')}`;
  const hydrant = `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round" fill="#ff6b6b"><rect x="22" y="44" width="56" height="16" rx="6"/><path d="M34 80V38q0-14 16-14t16 14v42z"/><rect x="28" y="76" width="44" height="10" rx="4"/><circle cx="50" cy="52" r="9" fill="#ffe14d"/></g>`;
  const parasol = `<g stroke="${INK}" stroke-width="4"><circle cx="50" cy="50" r="33" fill="#fff"/>${[0, 90, 180, 270].map((turn) => `<path d="M50 50V17A33 33 0 0 1 73.3 26.7Z" fill="#ff8fb0" transform="rotate(${turn} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="6" fill="#ffe14d"/></g>`;
  const spot = {
    fire: area('#ff8a8a', hydrant),
    gelato: area('#ffb3d1', parasol),
    scooter: `<rect x="6" y="6" width="88" height="88" rx="16" fill="#2b8f6c" stroke="#fff" stroke-width="5"/><g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M24 26h16l9 42h28"/><circle cx="51" cy="73" r="6" fill="#2b8f6c"/><circle cx="77" cy="73" r="6" fill="#2b8f6c"/></g>`,
    bus: `<rect x="6" y="6" width="88" height="288" rx="16" fill="#4f5878" stroke="#ffe14d" stroke-width="7" stroke-dasharray="20 12"/>${[62, 162, 262].map((y) => `<text x="50" y="${y}" font-size="36" text-anchor="middle" fill="#ffe14d">BUS</text>`).join('')}`,
    bike: `<rect x="6" y="6" width="88" height="88" rx="16" fill="#3f7fc4" stroke="#fff" stroke-width="5"/><g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><circle cx="29" cy="60" r="15"/><circle cx="71" cy="60" r="15"/><path d="M29 60L41 38H62L71 60M41 38L50 60L62 38M29 60H50M37 32h9M62 38V29h8"/></g>`,
    cow: `<rect x="6" y="6" width="88" height="88" rx="24" fill="#7fce5c" stroke="${INK}" stroke-width="5"/><g fill="none" stroke="#2e7f3f" stroke-width="5" stroke-linecap="round"><path d="M22 40l-4-12M22 40v-15M22 40l5-11M70 34l-4-11M70 34v-14M70 34l5-10M44 80l-4-12M44 80V66M44 80l5-11"/></g><g stroke="${INK}" stroke-width="3"><circle cx="72" cy="70" r="8" fill="#fff"/><circle cx="46" cy="44" r="8" fill="#ffe14d"/><circle cx="24" cy="66" r="7" fill="#ff8fb0"/></g>`,
  }[kind];
  return `<g transform="translate(${col * 100} ${row * 100})">${spot}</g>`;
}

export const drawBadge = (piece) => `<g class="badge" data-goal="${piece.id}" transform="translate(${piece.goal[1] * 100 + 2} ${piece.goal[0] * 100 + 2}) scale(.46)">${drawGoal({ ...piece, goal: [0, 0] })}</g>`;
export const drawCheck = () => `<g class="check"><circle cx="82" cy="18" r="16" fill="#2e9e57" stroke="${INK}" stroke-width="4"/><path d="M74 18l6 6 10-11" fill="none" stroke="#fff" stroke-width="5"/></g>`;
export const drawBubble = () => `<g id="bubble" aria-hidden="true"><path d="M-68-58h136q14 0 14 14v24q0 14-14 14H14L0 12L-14-6h-54q-14 0-14-14v-24q0-14 14-14z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><text y="-22" font-size="28" text-anchor="middle" fill="${INK}"></text></g>`;
