/** Where the game is: a page of its own, the screen of the drawn frame, or inside another game. The address counts only inside an iframe. */
export function readMode({ hash, isTop }) {
  if (isTop) return 'page';
  if (hash === '#incorporato') return 'embedded';
  return hash === '#console' ? 'console' : 'page';
}
