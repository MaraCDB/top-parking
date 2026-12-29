/**
 * Makes the back button of the phone or of the browser go back by one screen, and leave the game only from the home.
 * The page history holds one entry for each step of `navigation.depth`; `history` and `listen(type, listener)` are those of the window.
 * The function returned has to be called after every change of `navigation.depth`.
 */
export function connectBackButton({ history, listen, navigation }) {
  let position = history.state?.depth ?? 0;
  let isTravelling = false;
  let isGoingBack = false;

  const follow = () => {
    if (isTravelling || isGoingBack) return;
    const { depth } = navigation;
    if (depth < position) {
      isTravelling = true;
      history.go(depth - position);
      return;
    }
    while (position < depth) {
      position += 1;
      history.pushState({ depth: position }, '');
    }
  };

  listen('popstate', ({ state }) => {
    position = state?.depth ?? 0;
    if (!isTravelling) {
      isGoingBack = true;
      while (navigation.depth > position) navigation.goToPrevious();
      isGoingBack = false;
    }
    isTravelling = false;
    follow();
  });

  follow();
  return follow;
}
