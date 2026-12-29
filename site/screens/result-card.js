/** Time left to see the ambulance drive out before the result card covers the level. */
export const RESULT_DELAY = 1100;

/** Decides when the result card is up: `show` and `hide` draw it, `isMotionReduced` tells whether to skip the wait. */
export function createResultCard({ show, hide, isMotionReduced }) {
  let timer;
  let isOpen = false;

  const open = () => {
    clearTimeout(timer);
    if (isOpen) return;
    isOpen = true;
    show();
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
      clearTimeout(timer);
      timer = setTimeout(open, RESULT_DELAY);
    },
    /** Takes the card away, or forgets the one about to appear. */
    close() {
      clearTimeout(timer);
      if (!isOpen) return;
      isOpen = false;
      hide();
    },
  };
}
