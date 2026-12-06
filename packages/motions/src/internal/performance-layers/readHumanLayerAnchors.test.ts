import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { prepareBreath } from "../performance-breath/prepareBreath";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanLayerAnchors } from "./readHumanLayerAnchors";

const breath = prepareBreath();
const layered: IAutoMovieMotionHumanPerformanceState.ILayersOf[] = [
  {
    subject: "a",
    layers: [
      { source: { type: "wholeFilm", layer: breath }, cues: [] },
      { source: { type: "value", layer: breath, anchor: "calm" }, cues: [{ name: "onset", time: 0 }] },
      { source: { type: "value", layer: breath }, cues: [] },
    ],
  },
  {
    subject: "b",
    layers: [
      { source: { type: "value", layer: breath, anchor: "waiting" }, cues: [] },
      { source: { type: "value", layer: breath, anchor: "unplaced" } },
    ],
  },
];

test("lists the anchors of window layers whose cues are prepared, in cast order", () => {
  assert.deepEqual(readHumanLayerAnchors({ layered }), ["calm", "waiting"]);
});

test("lists only the placed ones when asked", () => {
  assert.deepEqual(readHumanLayerAnchors({ layered }, true), ["calm"]);
});
