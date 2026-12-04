const localContext =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [data-editor-shortcuts], [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]';

export function isModShortcut(event: KeyboardEvent, key: string) {
  return (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey &&
    event.key.toLowerCase() === key;
}

export function canUseGlobalShortcut(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.repeat) return false;
  const inLocalContext = (target: EventTarget | null) =>
    target instanceof Element && !!target.closest(localContext);
  return !event.composedPath().some(inLocalContext) &&
    !inLocalContext(document.activeElement) &&
    !document.querySelector('[aria-modal="true"], [data-slot="dialog-content"][data-state="open"], [data-slot="alert-dialog-content"][data-state="open"]');
}
