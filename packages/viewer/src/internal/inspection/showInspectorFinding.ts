import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import type { IAutoMovieViewerInspectorAction } from "../../inspector/IAutoMovieViewerInspectorAction";
import { locateInspectorFinding } from "./locateInspectorFinding";

/**
 * Pause the playhead at a finding's time and label its drawn paths, dispatching
 * the time the playhead actually reached.
 *
 * @param props Finding, drawn paths, playhead and inspector dispatch.
 */
export function showInspectorFinding(
  props: AutoMovieViewerInspector.IShowFindingRequest,
): void {
  const { observation, paths, playhead, dispatch }: AutoMovieViewerInspector.IShowFindingRequest = props;
  const action: IAutoMovieViewerInspectorAction.ILocate =
    locateInspectorFinding({ observation, paths });
  playhead.seek(action.seconds);
  playhead.pause();
  dispatch({
    ...action,
    seconds: playhead.getSnapshot().seconds,
  });
}
