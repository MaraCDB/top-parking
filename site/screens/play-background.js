import { drawPlayScene, placeStreet } from '../art/play-scene.js';

const CITY_PART = 0.8;
const CITY_MOST = 130;
const AROUND_BOARD = ['#message', '#go-home', 'footer'];

/** Keeps the scenery behind a level in step with the place of the board, inside the game `root`. */
export function createPlayBackground(root) {
  const board = root.querySelector('#board');
  const city = root.querySelector('#play-city');
  const scene = root.querySelector('#play-scene');
  let drawnFor = '';

  const fit = () => {
    const { left, top, width, height } = root.getBoundingClientRect();
    if (!width) return;
    const boxOf = (element) => {
      const box = element.getBoundingClientRect();
      return { left: box.left - left, top: box.top - top, right: box.right - left, bottom: box.bottom - top };
    };
    const lot = boxOf(board);
    const taken = [lot, ...AROUND_BOARD.map((selector) => boxOf(root.querySelector(selector)))];
    const key = JSON.stringify([width, height, taken]);
    if (key === drawnFor) return;
    drawnFor = key;
    const street = placeStreet({ laneTop: lot.top, cell: ((lot.right - lot.left) / board.viewBox.baseVal.width) * 100 });
    city.style.top = `${street.horizon}px`;
    city.style.height = `${Math.min(CITY_MOST, Math.max(0, street.horizon * CITY_PART))}px`;
    scene.innerHTML = drawPlayScene({ width, height, street, taken });
  };

  const observer = new ResizeObserver(fit);
  [root, root.querySelector('#board-area'), root.querySelector('#message')].forEach((element) => observer.observe(element));
  return { fit };
}
