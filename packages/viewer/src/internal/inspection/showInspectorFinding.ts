import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { selectFindingSubjects } from "./selectFindingSubjects";

/**
 * Pause the playhead at a finding's time and label the drawn objects it
 * concerns, dispatching the time the playhead actually reached. What the
 * subject does not draw is told by its path.
 *
 * @param props Finding, drawn paths, playhead and inspector dispatch.
 */
export function showInspectorFinding(
  props: AutoMovieViewerInspector.IShowFindingRequest,
): void {
  const { observation, paths, playhead, dispatch }: AutoMovieViewerInspector.IShowFindingRequest = props;
  const { patterns, undrawn }: ReturnType<typeof selectFindingSubjects> =
    selectFindingSubjects(observation.finding, paths);
  playhead.pause();
  playhead.seek(observation.time.filmTime);
  dispatch({
    type: "locate",
    seconds: playhead.getSnapshot().seconds,
    label: patterns,
  });
  if (undrawn.length !== 0)
    dispatch({
      type: "refuse",
      error: `Not drawn at this second: ${undrawn.join(", ")}`,
    });
}
