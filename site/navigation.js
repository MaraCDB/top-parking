/**
 * Moves between the screens. `show(name)` makes one visible; `screens` holds home, play and levels, filled in later.
 * From the list of the levels, choosing again the level left under way resumes it; the home forgets it.
 */
export function createNavigation({ show, screens }) {
  let waitingLevel = null;

  const openHome = () => {
    waitingLevel = null;
    show('home');
    screens.home.focus();
  };

  const openLevels = () => {
    show('levels');
    screens.levels.render();
  };

  return {
    openHome,
    openLevels,
    openFromGame(name) {
      screens.play.stop();
      if (name === 'home') {
        openHome();
        return;
      }
      waitingLevel = screens.play.levelUnderway;
      openLevels();
    },
    startLevel(index) {
      show('game');
      if (index === waitingLevel) screens.play.resume();
      else screens.play.start(index);
    },
  };
}
