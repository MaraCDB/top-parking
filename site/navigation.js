/**
 * Moves between the screens. `show(name)` makes one visible; `screens` holds home, play, levels and album, filled in later.
 * From the list of the levels, choosing again the level left under way resumes it; the home forgets it.
 * The album leads back to the screen it was opened from.
 */
export function createNavigation({ show: showScreen, screens }) {
  let shown = 'home';
  let waitingLevel = null;
  let isAlbumOverGame = false;

  const show = (name) => {
    shown = name;
    showScreen(name);
  };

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

  const closeAlbum = () => {
    if (!isAlbumOverGame) {
      openLevels();
      return;
    }
    show('game');
    screens.play.resume();
  };

  const openFromGame = (name, page) => {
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
  };

  return {
    /** How many steps back there are before leaving the game: none from the home, unless its box is open. */
    get depth() {
      if (shown === 'home') return screens.home.isBoxOpen ? 1 : 0;
      if (shown === 'levels') return 1;
      return shown === 'album' && isAlbumOverGame ? 3 : 2;
    },
    /** True when leaving the page would lose the moves of a level. */
    get isLevelUnderway() {
      const isAttemptOpen = shown === 'game' || (shown === 'album' && isAlbumOverGame);
      return (isAttemptOpen ? screens.play.levelUnderway : waitingLevel) !== null;
    },
    openHome,
    openLevels,
    openAlbumFromLevels() {
      isAlbumOverGame = false;
      openAlbum();
    },
    closeAlbum,
    openFromGame,
    /** Goes back by one step: closes the box of the home or the album, otherwise goes home. Returns false when there is nothing to go back to. */
    goBack() {
      if (shown === 'home') return screens.home.closeBox();
      if (shown === 'album') closeAlbum();
      else if (shown === 'game') openFromGame('home');
      else openHome();
      return true;
    },
    /** Goes back by one step of `depth`: like `goBack`, but from the game to the list of the levels. */
    goToPrevious() {
      if (shown === 'home') screens.home.closeBox();
      else if (shown === 'album') closeAlbum();
      else if (shown === 'game') openFromGame('levels');
      else openHome();
    },
    startLevel(index) {
      show('game');
      if (index === waitingLevel) screens.play.resume();
      else screens.play.start(index);
    },
  };
}
