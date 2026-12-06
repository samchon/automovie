import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import {
  AutoMovieViewerInspector,
  AutoMovieViewerInspectorPlayhead,
  type IAutoMovieViewerInspectorAction,
  type IAutoMovieViewerInspectorState,
} from "@automovie/viewer";
import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { locateInspectorFinding } from "../internal/inspection/locateInspectorFinding";

/**
 * Showing a finding during playback leaves the request, the playhead and the
 * labels at the witness, in the order the page runs them.
 *
 * Scenarios:
 *
 * 1. Playing at 3 s, the panel's handler runs, then the time readout's effect
 *    applies its stop rule to the snapshot it renders. Reducing both edits in
 *    that order leaves `at` at the 1.5 s witness with the arm and bed labelled,
 *    and the playhead stopped at 1.5 s.
 * 2. The earlier order, pausing in place and then locating, lets the readout's
 *    stop edit overwrite `at` with 3 s while keeping the labels: the defect
 *    this order removes.
 * 3. The stop rule implies no edit for a playing snapshot or for a snapshot that
 *    was already stopped.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names selection, seek, pause and restoration behavior when revealing a finding.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the finding reveal operation using controlled request and playhead snapshots, then reads the changed and restored state.
 * @evidence contracts/development/testing.md#independent-expectations The supplied witness second and affected paths determine the paused target and labels. The order and original playhead state determine whether a previous paused second can be restored.
 */
export function test_viewer_inspector_show_inspector_finding(): void {
  const paths: string[] = ["actor", "actor/arm", "bed", "bed/base"];
  const witness: IAutoMovieInspectionDiagnostics.IObservation = {
    time: { filmTime: 1.5 },
    finding: {
      check: "collision",
      key: "pair",
      code: "scene-penetration",
      paths: ["actor/arm", "bed/base"],
      category: "error",
      confidence: "confirmed",
      message: "Overlap.",
      witness: {},
    },
  };

  // 1. The handler, then the readout's effect.
  const shown: IRun = run(
    (playhead: AutoMovieViewerInspectorPlayhead, dispatch: IDispatch): void =>
      AutoMovieViewerInspector.showFinding({
        observation: witness,
        paths,
        playhead,
        dispatch,
      }),
  );
  TestValidator.equals(
    "the request and the playhead stop at the witness with its entities labelled",
    [
      shown.state.error,
      shown.state.request.sampling,
      shown.state.request.inspection.label,
      shown.playhead.getSnapshot().seconds,
      shown.playhead.getSnapshot().playing,
    ],
    [
      null,
      { kind: "at", seconds: [1.5] },
      ["actor/arm", "bed/base"],
      1.5,
      false,
    ],
  );

  // 2. Pausing in place first lets the stop edit win.
  const earlier: IRun = run(
    (playhead: AutoMovieViewerInspectorPlayhead, dispatch: IDispatch): void => {
      playhead.pause();
      dispatch(locateInspectorFinding({ observation: witness, paths }));
    },
  );
  TestValidator.equals(
    "the earlier order returns to the paused second with only the labels",
    [earlier.state.request.sampling, earlier.state.request.inspection.label],
    [{ kind: "at", seconds: [3] }, ["actor/arm", "bed/base"]],
  );

  // 3. No stop, no edit.
  const playing: AutoMovieViewerInspectorPlayhead =
    new AutoMovieViewerInspectorPlayhead();
  playing.setDuration(4);
  playing.play();
  TestValidator.equals(
    "playing and already stopped snapshots imply nothing",
    [
      AutoMovieViewerInspector.stopTime(true, playing.getSnapshot()),
      AutoMovieViewerInspector.stopTime(false, {
        ...playing.getSnapshot(),
        playing: false,
      }),
    ],
    [null, null],
  );
}

/** Where a handler sends its request edits. */
type IDispatch = (action: IAutoMovieViewerInspectorAction) => void;

/** The reduced request and the playhead after one handled click. */
interface IRun {
  state: IAutoMovieViewerInspectorState;
  playhead: AutoMovieViewerInspectorPlayhead;
}

/**
 * Play from 3 s of a 4 s subject under an even sampling, run a click handler,
 * then the readout's stop rule, and reduce every edit in order.
 */
function run(
  handler: (
    playhead: AutoMovieViewerInspectorPlayhead,
    dispatch: IDispatch,
  ) => void,
): IRun {
  const playhead: AutoMovieViewerInspectorPlayhead =
    new AutoMovieViewerInspectorPlayhead();
  playhead.setDuration(4);
  playhead.seek(3);
  playhead.play();
  const actions: IAutoMovieViewerInspectorAction[] = [];
  const was: boolean = playhead.getSnapshot().playing;
  handler(playhead, (action: IAutoMovieViewerInspectorAction): void => {
    actions.push(action);
  });
  const stop: IAutoMovieViewerInspectorAction.ITime | null =
    AutoMovieViewerInspector.stopTime(was, playhead.getSnapshot());
  if (stop !== null) actions.push(stop);
  return {
    state: actions.reduce(
      AutoMovieViewerInspector.reduceState,
      AutoMovieViewerInspector.createState("?from=0&to=4&rate=24"),
    ),
    playhead,
  };
}
