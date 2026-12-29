/** Time left to see the ambulance drive out before the result card covers the level. */
export const RESULT_DELAY = 1100;

/** Decides when the result card is up: `show` and `hide` draw it, `isMotionReduced` tells whether to skip the wait. */
export function createResultCard({ show, hide, isMotionReduced }) {
  let timer;
  let isOpen = false;
  let isWaiting = false;

  const forget = () => {
    clearTimeout(timer);
    isWaiting = false;
  };

  const open = () => {
    forget();
    if (isOpen) return;
    isOpen = true;
    show();
  };

  const wait = () => {
    clearTimeout(timer);
    isWaiting = true;
    timer = setTimeout(open, RESULT_DELAY);
  };

  return {
    /** Shows the card at once. */
    open,
    /** Shows the card when the last vehicle has finished moving. */
    openAfterMove() {
      if (isMotionReduced()) {
        open();
        return;
      }
      wait();
    },
    /** Stops the time of a card about to appear. */
    pause: () => clearTimeout(timer),
    /** Starts again, from the beginning, the time stopped by `pause`. */
    resume() {
      if (isWaiting) wait();
    },
    /** Takes the card away, or forgets the one about to appear. */
    close() {
      forget();
      if (!isOpen) return;
      isOpen = false;
      hide();
    },
  };
}
