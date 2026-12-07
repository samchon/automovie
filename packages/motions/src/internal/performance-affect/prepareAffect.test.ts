import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanLayer } from "@automovie/interface";

import { standingPerformanceState } from "../test/motions/standingPerformanceState";

import { prepareAffect } from "./prepareAffect";

test("lays every display's tracks on the head and trunk channels", async () => {
  const { context } = await standingPerformanceState();
  const layer: IAutoMovieMotionHumanLayer = prepareAffect([
    { kind: "yawn", time: 0 },
    { kind: "gasp", time: 7 },
  ]);
  assert.equal(layer.name, "affect");
  assert.deepEqual(layer.channels, ["head", "trunk"]);
  // A yawn moves three bones and a gasp four.
  const part = layer.prepare({ ...context, actions: () => [] }, { start: 0, end: 10 });
  assert.equal(part.tracks.length, 3 + 4);
});

test("refuses a display that cannot fit when the layer is made", () => {
  assert.throws(() => prepareAffect([{ kind: "gasp", time: 0, duration: 0.1 }]));
});
