/** The button that starts the whole game again, inside `root`, and the box that asks first; `onReset` is called only after a yes, `onToggle` every time the box opens or closes. */
export function createResetBox({ root, onReset, onToggle }) {
  const find = (selector) => root.querySelector(selector);
  const layer = find('#reset');
  const askButton = find('#ask-reset');
  const keepButton = find('#keep-game');
  const confirmButton = find('#confirm-reset');

  const setOpen = (isOpen) => {
    [...root.children].forEach((element) => { element.inert = isOpen && element !== layer; });
    layer.hidden = !isOpen;
    onToggle();
  };

  const close = () => {
    setOpen(false);
    askButton.focus({ preventScroll: true });
  };

  askButton.addEventListener('click', () => {
    setOpen(true);
    keepButton.focus({ preventScroll: true });
  });
  keepButton.addEventListener('click', close);
  confirmButton.addEventListener('click', () => {
    setOpen(false);
    onReset();
  });
  layer.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
    if (event.key !== 'Tab') return;
    event.preventDefault();
    (event.target === keepButton ? confirmButton : keepButton).focus();
  });

  return {
    get isOpen() { return !layer.hidden; },
    /** Answers no. */
    close,
    /** Shows or hides the button. */
    setOffered(isOffered) { askButton.hidden = !isOffered; },
  };
}
