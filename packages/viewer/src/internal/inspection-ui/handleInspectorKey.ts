import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorAction } from "../../inspector/IAutoMovieViewerInspectorAction";
import { joinInspectorCommands } from "./joinInspectorCommands";
import { runInspectorKey } from "./runInspectorKey";

/**
 * Run the command of a key and tell the second it asked to show.
 *
 * When a command dispatches an action other than `"time"`, it is forwarded to
 * `dispatch` when supplied, or refused instead of being silently dropped.
 */
export function handleInspectorKey(
  event: AutoMovieViewerInspector.IHandleKeyEvent,
  playhead: AutoMovieViewerInspectorPlayhead,
  fps: number | null,
  commands: readonly AutoMovieViewerInspector.ICommand[] = [],
  dispatch?: (action: IAutoMovieViewerInspectorAction) => void,
): AutoMovieViewerInspector.IHandleKeyResult {
  let seconds: number | null = null;
  const handled: boolean = runInspectorKey(
    event,
    joinInspectorCommands(commands),
    {
      ...{ playhead, fps },
      dispatch: (action: IAutoMovieViewerInspectorAction): void => {
        if (action.type === "time") seconds = action.seconds;
        if (dispatch !== undefined) {
          dispatch(action);
          return;
        }
        if (action.type !== "time")
          throw new Error(
            `Inspector key command dispatched "${action.type}", which requires a dispatch callback.`,
          );
      },
    },
  );
  return { handled, seconds };
}
