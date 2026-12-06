import type { IAutoMovieMotionHumanLayer } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareBreath } from "./prepareBreath";

test("adds the tidal angles to the trunk and shoulder girdles over the window", async () => {
  const { context } = await standingPerformanceState();
  const layer: IAutoMovieMotionHumanLayer = prepareBreath({ rate: 15 });
  assert.equal(layer.name, "breath");
  assert.deepEqual(layer.channels, ["trunk"]);
  const part = layer.prepare({ ...context, actions: () => [] }, { start: 2, end: 9 });
  assert.deepEqual(
    part.tracks.map((track) => (track.type === "joint" ? [track.bone, track.blend, track.start, track.end] : [])),
    [
      ["chest", "add", 2, 9],
      ["upperChest", "add", 2, 9],
      ["spine", "add", 2, 9],
      ["leftShoulder", "add", 2, 9],
      ["rightShoulder", "add", 2, 9],
    ],
  );
});

test("replays the same breathing for the same performer's streams", async () => {
  const { context } = await standingPerformanceState();
  const layer: IAutoMovieMotionHumanLayer = prepareBreath();
  const read = () => layer.prepare({ ...context, actions: () => [] }, { start: 0, end: 20 });
  assert.deepEqual(read(), read());
});

test("refuses a rate at or below zero and an exertion level outside 0 to 1", () => {
  assert.throws(() => prepareBreath({ rate: 0 }), AutoMovieMotionHumanRefusal);
  assert.throws(() => prepareBreath({ exertion: [{ level: 2, end: 1 }] }), AutoMovieMotionHumanRefusal);
  assert.equal(prepareBreath({ rate: 0.1 }).name, "breath");
});
