/**
 * Moves between the screens. `show(name)` makes one visible; `screens` holds home, play, levels and album, filled in later.
 * From the list of the levels, choosing again the level left under way resumes it; the home forgets it.
 * The album leads back to the screen it was opened from.
 */
export function createNavigation({ show, screens }) {
  let waitingLevel = null;
  let isAlbumOverGame = false;

  const openHome = () => {
    waitingLevel = null;
    show('home');
    screens.home.focus();
  };

  const openLevels = () => {
    show('levels');
    screens.levels.render();
  };

  const openAlbum = (page) => {
    show('album');
    screens.album.open(page);
  };

  return {
    openHome,
    openLevels,
    openAlbumFromLevels() {
      isAlbumOverGame = false;
      openAlbum();
    },
    closeAlbum() {
      if (!isAlbumOverGame) {
        openLevels();
        return;
      }
      show('game');
      screens.play.resume();
    },
    openFromGame(name, page) {
      screens.play.stop();
      if (name === 'album') {
        isAlbumOverGame = true;
        openAlbum(page);
        return;
      }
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
