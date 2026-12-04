// Explicit workspace actions such as sign-out can ask the active editor to
// confirm before performing a mutation or leaving the page.
export const leaveEditorEvent = "qingzhou:leave-editor";

export function requestEditorExit(proceed: () => void) {
  const event = new CustomEvent(leaveEditorEvent, {
    cancelable: true,
    detail: proceed,
  });
  if (window.dispatchEvent(event)) proceed();
}
