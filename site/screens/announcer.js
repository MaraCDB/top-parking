/** Time each announcement stays when another one is waiting. */
export const ANNOUNCEMENT_TIME = 3000;

/** Shows announcements one after another; the last one stays. `show` gets the one to show, or null when there is none. */
export function createAnnouncer({ show }) {
  let waiting = [];
  let timer;

  const showFirst = () => {
    clearTimeout(timer);
    show(waiting[0] ?? null);
    if (waiting.length < 2) return;
    timer = setTimeout(() => {
      waiting = waiting.slice(1);
      showFirst();
    }, ANNOUNCEMENT_TIME);
  };

  return {
    /** Queues more announcements. */
    add(announcements) {
      const isIdle = waiting.length < 2;
      waiting = [...waiting, ...announcements];
      if (isIdle && announcements.length) showFirst();
    },
    /** Takes away the one shown and those still waiting. */
    dismiss() {
      waiting = [];
      showFirst();
    },
    /** Stops the time while the screen is hidden. */
    pause: () => clearTimeout(timer),
    /** Starts again from the one shown when the time was stopped. */
    resume: showFirst,
  };
}
