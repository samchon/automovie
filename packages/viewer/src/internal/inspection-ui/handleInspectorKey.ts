import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorAction } from "../../inspector/IAutoMovieViewerInspectorAction";
import { joinInspectorCommands } from "./joinInspectorCommands";
import { runInspectorKey } from "./runInspectorKey";

/** Run the command of a key and tell the second it asked to show. */
export function handleInspectorKey(
  event: AutoMovieViewerInspector.IHandleKeyEvent,
  playhead: AutoMovieViewerInspectorPlayhead,
  fps: number | null,
  commands: readonly AutoMovieViewerInspector.ICommand[] = [],
): AutoMovieViewerInspector.IHandleKeyResult {
  let seconds: number | null = null;
  const handled: boolean = runInspectorKey(
    event,
    joinInspectorCommands(commands),
    {
      ...{ playhead, fps },
      dispatch: (action: IAutoMovieViewerInspectorAction): void => {
        if (action.type === "time") seconds = action.seconds;
      },
    },
  );
  return { handled, seconds };
}
