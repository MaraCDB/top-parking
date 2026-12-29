/**
 * Moves between the screens. `show(name)` makes one visible; `screens` holds home, play and levels, filled in later.
 * The list of the levels remembers where it was opened from: the way back leads to the waiting attempt or to the home.
 */
export function createNavigation({ show, screens }) {
  let isAttemptWaiting = false;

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
      isAttemptWaiting = false;
      openLevels();
    },
    openFromGame(name) {
      screens.play.stop();
      if (name === 'home') {
        openHome();
        return;
      }
      isAttemptWaiting = true;
      openLevels();
    },
    startLevel(index) {
      show('game');
      screens.play.start(index);
    },
    leaveLevels() {
      if (!isAttemptWaiting) {
        openHome();
        return;
      }
      show('game');
      screens.play.resume();
    },
  };
}
