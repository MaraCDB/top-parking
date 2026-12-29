const DIRECTIONS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const NEAREST_STEP = 6;
const SIDE_WEIGHT = 2.2;
const SCROLL_STEP = 90;
const TARGETS = 'button, a[href], .vehicle:not([tabindex="-1"])';
const START_TARGETS = '#play, .vehicle';

const centerOf = ({ x, y, width, height }) => [x + width / 2, y + height / 2];
const halfAlong = ({ width, height }, [stepX, stepY]) => Math.abs(width * stepX + height * stepY) / 2;

/**
 * The index in `targets` of the nearest rectangle in the direction of an arrow key.
 * `current` is an index too: it stays when nothing lies that way. From -1 the first target is taken.
 * A target lies that way when its center does, or when it sticks out that way by at least the size of the current one.
 */
export function nextFocus(current, targets, key) {
  if (!targets[current]) return targets.length ? 0 : -1;
  const direction = DIRECTIONS[key];
  const [stepX, stepY] = direction;
  const [startX, startY] = centerOf(targets[current]);
  const startHalf = halfAlong(targets[current], direction);
  let nearest = current;
  let shortest = Infinity;
  targets.forEach((target, index) => {
    const [x, y] = centerOf(target);
    const ahead = (x - startX) * stepX + (y - startY) * stepY;
    const overhang = ahead + halfAlong(target, direction) - startHalf;
    const along = overhang >= startHalf * 2 ? Math.max(ahead, overhang) : ahead;
    const distance = along + Math.abs((x - startX) * stepY + (y - startY) * stepX) * SIDE_WEIGHT;
    if (index !== current && along >= NEAREST_STEP && distance < shortest) [nearest, shortest] = [index, distance];
  });
  return nearest;
}

/**
 * The buttons of the drawn console, acting on the page `root` (a document).
 * The cross chooses, or moves the vehicle in hand; A takes and leaves a vehicle and presses the buttons;
 * B leaves the vehicle, otherwise calls `goBack`. What is chosen is what has the focus.
 * Taking a vehicle sends it a `take` event.
 * A vehicle that has just driven out still counts as in hand for one key, so that B pressed to leave it does not go back.
 */
export function createControls({ root, goBack }) {
  let marked = null;
  let carried = null;
  let isInUse = false;

  const mark = () => {
    const chosen = isInUse && root.activeElement?.matches(TARGETS) ? root.activeElement : null;
    if (chosen === marked) return;
    marked?.classList.remove('is-chosen');
    chosen?.classList.add('is-chosen');
    marked = chosen;
  };

  const leaveVehicle = () => {
    carried?.classList.remove('is-carried');
    carried = null;
  };

  const findTargets = () => [...root.querySelectorAll(TARGETS)].filter((element) => {
    const isUseful = element === root.activeElement || element.getAttribute('aria-disabled') !== 'true';
    return isUseful && element.getClientRects().length > 0 && !element.closest('[inert]');
  });

  const choose = (element) => {
    element.focus({ preventScroll: true });
    if (!element.matches('.vehicle')) element.scrollIntoView({ block: 'nearest' });
  };

  const chooseFirst = (targets) => {
    const start = targets.find((element) => element.matches(START_TARGETS)) ?? targets[0];
    if (start) choose(start);
  };

  const move = (key) => {
    const targets = findTargets();
    const current = targets.indexOf(root.activeElement);
    if (current < 0) {
      chooseFirst(targets);
      return;
    }
    const next = nextFocus(current, targets.map((element) => element.getBoundingClientRect()), key);
    if (next === current) scrollBy(...DIRECTIONS[key].map((step) => step * SCROLL_STEP));
    else choose(targets[next]);
  };

  const carry = (key) => {
    if (carried.getAttribute('tabindex') !== '-1') {
      carried.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      return;
    }
    leaveVehicle();
    move(key);
  };

  const pressA = () => {
    const targets = findTargets();
    const chosen = root.activeElement;
    if (!targets.includes(chosen)) chooseFirst(targets);
    else if (!chosen.matches('.vehicle')) chosen.click();
    else {
      carried = chosen;
      carried.classList.add('is-carried');
      carried.dispatchEvent(new Event('take', { bubbles: true }));
    }
  };

  root.addEventListener('focusin', () => {
    if (carried !== root.activeElement) leaveVehicle();
    mark();
  });
  root.addEventListener('pointerdown', () => {
    isInUse = false;
    leaveVehicle();
    mark();
  }, true);

  return {
    /** Presses a key of the console: an arrow (`ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`), `a` or `b`. */
    press(key) {
      isInUse = true;
      if (carried && !carried.isConnected) leaveVehicle();
      if (carried && DIRECTIONS[key]) carry(key);
      else if (carried) leaveVehicle();
      else if (key === 'a') pressA();
      else if (key === 'b') goBack();
      else move(key);
      mark();
    },
  };
}
