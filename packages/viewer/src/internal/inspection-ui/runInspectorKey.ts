import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { isInspectorControl } from "./isInspectorControl";

/**
 * Run the command a key press names.
 *
 * A press that something else answered, that belongs to an input method or that
 * a control takes is left alone, and so is one whose command is off.
 *
 * @returns Whether a command ran.
 */
export function runInspectorKey(
  event: AutoMovieViewerInspector.IHandleKeyEvent,
  commands: readonly AutoMovieViewerInspector.ICommand[],
  context: AutoMovieViewerInspector.ICommandContext,
): boolean {
  if (event.defaultPrevented === true || event.isComposing === true)
    return false;
  if (event.metaKey) return false;
  const command: AutoMovieViewerInspector.ICommand | undefined = commands.find(
    ({ keys }): boolean => keys.some((key): boolean => matches(event, key)),
  );
  if (command === undefined) return false;
  if (
    event.target !== null &&
    isInspectorControl(event.target, event.root ?? null)
  )
    return false;
  if ((command.refusal?.(context) ?? null) !== null) return false;
  command.run(context);
  return true;
}

/** Whether a press is the declared key; a letter has no case. */
function matches(
  event: AutoMovieViewerInspector.IHandleKeyEvent,
  key: AutoMovieViewerInspector.ICommandKey,
): boolean {
  return (
    fold(event.key) === fold(key.key) &&
    event.ctrlKey === (key.ctrl ?? false) &&
    event.altKey === (key.alt ?? false) &&
    (key.shift === undefined || (event.shiftKey ?? false) === key.shift)
  );
}

function fold(key: string): string {
  return key.length === 1 ? key.toLowerCase() : key;
}
