const HOLDER_ATTRIBUTE = "data-keyboard-holder";

// iOS opens the keyboard only for a focus inside the tap, then keeps it while the focus moves
// between fields: this field holds it until the form is open
export function openKeyboard() {
  if (!matchMedia("(pointer: coarse)").matches) return;

  const holder = document.createElement("input");
  holder.toggleAttribute(HOLDER_ATTRIBUTE, true);
  holder.setAttribute("inputmode", "decimal");
  holder.autocomplete = "off";
  holder.tabIndex = -1;
  // text-base: iOS zooms in on a field with smaller text
  holder.className = "fixed inset-s-0 top-0 size-px text-base opacity-0";
  holder.addEventListener("blur", () => holder.remove(), { once: true });
  document.body.append(holder);
  holder.focus({ preventScroll: true });
}

export function isKeyboardHeld() {
  return document.activeElement?.hasAttribute(HOLDER_ATTRIBUTE) === true;
}

// iOS handles the holder's focus with the next frame: moved sooner, it would forget the tap
export function passKeyboardTo(input: HTMLElement | null) {
  requestAnimationFrame(() => {
    if (isKeyboardHeld()) input?.focus({ preventScroll: true });
  });
}
