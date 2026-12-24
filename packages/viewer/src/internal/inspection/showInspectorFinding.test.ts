import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorAction } from "../../inspector/IAutoMovieViewerInspectorAction";
import type { IAutoMovieViewerInspectorState } from "../../inspector/IAutoMovieViewerInspectorState";

import { createInspectorState } from "./createInspectorState";
import { reduceInspectorState } from "./reduceInspectorState";
import { showInspectorFinding } from "./showInspectorFinding";
import { stopInspectorTime } from "./stopInspectorTime";

const witness: IAutoMovieInspectionDiagnostics.IObservation = {
  time: { filmTime: 1.25 },
  finding: {
    check: "collision",
    key: "arm-floor",
    code: "scene-penetration",
    paths: ["hero/hand", "room/floor"],
    category: "error",
    confidence: "confirmed",
    message: "The hand crosses the floor.",
    witness: {},
  },
};
const paths = ["hero", "hero/hand", "room", "room/floor"];

/** Open a playing review at a different second from the stored finding. */
function playingReview(): AutoMovieViewerInspectorPlayhead {
  const playhead = new AutoMovieViewerInspectorPlayhead();
  playhead.setDuration(5);
  playhead.seek(3.5);
  playhead.play();
  return playhead;
}

/** What showing the finding asks of the page. */
function show(
  playhead: AutoMovieViewerInspectorPlayhead,
  drawn: readonly string[],
): IAutoMovieViewerInspectorAction[] {
  const actions: IAutoMovieViewerInspectorAction[] = [];
  showInspectorFinding({
    observation: witness,
    paths: drawn,
    playhead,
    dispatch: (action) => {
      assert.equal(playhead.getSnapshot().seconds, 1.25);
      assert.equal(playhead.getSnapshot().playing, false);
      actions.push(action);
    },
  });
  return actions;
}

function reduce(
  actions: readonly IAutoMovieViewerInspectorAction[],
): IAutoMovieViewerInspectorState {
  return actions.reduce(
    reduceInspectorState,
    createInspectorState("?from=0&to=5&rate=20&label=stage"),
  );
}

void test("stops at a finding before the panel's stop action can override its seek", () => {
  const playhead = playingReview();
  const actions = show(playhead, paths);
  const stop = stopInspectorTime(true, playhead.getSnapshot());
  assert.deepEqual(stop, { type: "time", seconds: 1.25 });
  assert.ok(stop);
  const result = reduce([...actions, stop]);
  assert.deepEqual(result.request.sampling, { kind: "at", seconds: [1.25] });
  assert.deepEqual(result.request.inspection.label, ["!hero/hand", "!room/floor"]);
  assert.equal(result.error, null);
});

void test("labels what is drawn and tells what is not", () => {
  const result = reduce(show(playingReview(), ["hero", "room/floor"]));
  assert.deepEqual(result.request.sampling, { kind: "at", seconds: [1.25] });
  assert.deepEqual(result.request.inspection.label, ["!room/floor"]);
  assert.equal(result.error, "Not drawn at this second: hero/hand");
});

void test("a stopped review only emits a time edit on the transition from playing", () => {
  const playhead = playingReview();
  assert.equal(stopInspectorTime(true, playhead.getSnapshot()), null);
  playhead.pause();
  assert.equal(stopInspectorTime(false, playhead.getSnapshot()), null);
  const stop = stopInspectorTime(true, playhead.getSnapshot());
  assert.ok(stop);
  const earlier = reduce([...show(playingReview(), paths), stop]);
  assert.deepEqual(earlier.request.sampling, { kind: "at", seconds: [3.5] });
  assert.deepEqual(earlier.request.inspection.label, ["!hero/hand", "!room/floor"]);
});
