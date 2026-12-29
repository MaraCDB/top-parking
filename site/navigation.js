/**
 * Moves between the screens. `show(name)` makes one visible; `screens` holds home, play and levels, filled in later.
 * The way back from the list of the levels leads to the attempt it was opened from, if still under way, or to the home.
 */
export function createNavigation({ show, screens }) {
  let isFromGame = false;

  const openHome = () => {
    show('home');
    screens.home.focus();
  };

  const openLevels = () => {
    show('levels');
    screens.levels.render();
  };

  return {
    openFromHome() {
      isFromGame = false;
      openLevels();
    },
    openFromGame(name) {
      screens.play.stop();
      if (name === 'home') {
        openHome();
        return;
      }
      isFromGame = true;
      openLevels();
    },
    startLevel(index) {
      show('game');
      screens.play.start(index);
    },
    leaveLevels() {
      if (!isFromGame || !screens.play.isUnderway) {
        openHome();
        return;
      }
      show('game');
      screens.play.resume();
    },
  };
}
