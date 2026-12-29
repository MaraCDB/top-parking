/** Time each announcement stays when another one is waiting. */
export const ANNOUNCEMENT_TIME = 3000;

/** Shows announcements one after another, the last one stays; or all together. `show` gets the list of those to show now. */
export function createAnnouncer({ show }) {
  let waiting = [];
  let isTogether = false;
  let timer;

  const showNow = () => {
    clearTimeout(timer);
    show(isTogether ? waiting : waiting.slice(0, 1));
    if (isTogether || waiting.length < 2) return;
    timer = setTimeout(() => {
      waiting = waiting.slice(1);
      showNow();
    }, ANNOUNCEMENT_TIME);
  };

  return {
    /** Queues more announcements. */
    add(announcements) {
      const isIdle = isTogether || waiting.length < 2;
      waiting = [...waiting, ...announcements];
      if (isIdle && announcements.length) showNow();
    },
    /** Shows together the current one and those still waiting, until they are dismissed. */
    showAll() {
      isTogether = true;
      showNow();
    },
    /** Takes away the one shown and those still waiting. */
    dismiss() {
      waiting = [];
      isTogether = false;
      showNow();
    },
    /** Stops the time while the screen is hidden. */
    pause: () => clearTimeout(timer),
    /** Starts again from what was shown when the time was stopped. */
    resume: showNow,
  };
}
