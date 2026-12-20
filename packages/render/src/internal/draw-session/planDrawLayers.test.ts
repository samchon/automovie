import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMoviePlaybackLayer, IAutoMoviePlaybackTimeline, IAutoMovieSequenceDisplay } from "@automovie/interface";

import type { IPlanDrawPictureResult } from "./IPlanDrawPictureResult";
import { planDrawLayers } from "./planDrawLayers";
import { planDrawPicture } from "./planDrawPicture";

const sequence: IAutoMovieSequenceDisplay = {
  id: "seq",
  name: null,
  fps: 24,
  shots: [
    { shot: "a", trim: null, transition: null },
    { shot: "b", trim: null, transition: { kind: "crossDissolve", duration: 0.5 } },
  ],
};
const cut: IAutoMoviePlaybackTimeline = {
  runtime: 2,
  entries: [
    { entry: 0, shot: "a", start: 0, played: 1.5, offset: 0 },
    { entry: 1, shot: "b", start: 1, played: 1, offset: 0 },
  ],
};
async function seekShot(): Promise<void> {}

test("plans no layers for an uncut subject or a single full live shot", () => {
  assert.equal(planDrawLayers("film", {}, 1.25), null);
  assert.equal(planDrawLayers("film", { sequence, cut }, 0.5), null);
});

test("plans both layers of a dissolve, halfway through", () => {
  const layers: IAutoMoviePlaybackLayer[] | null = planDrawLayers("film", { sequence, cut, seekShot }, 1.25);
  assert.deepEqual(layers, [
    { entry: 0, shot: "a", time: 1.25, weight: 0.5, live: false },
    { entry: 1, shot: "b", time: 0.25, weight: 0.5, live: true },
  ]);
});

test("refuses a dissolve whose outgoing shot the subject cannot place", () => {
  assert.throws(() => planDrawLayers("film", { sequence, cut }, 1.25), {
    message: 'Subject "film" draws a crossDissolve into sequence entry 1 at 1.25 s, but supplies no seekShot to place the outgoing shot "a"',
  });
});

test("shows the heavier layer, the incoming one on a tie, and places the live entry otherwise", () => {
  const blended: IPlanDrawPictureResult = planDrawPicture("film", { sequence, cut, seekShot }, 1.25);
  assert.equal(blended.shown?.shot, "b");
  assert.equal(blended.placed, blended.shown);
  const plain: IPlanDrawPictureResult = planDrawPicture("film", { sequence, cut }, 0.5);
  assert.deepEqual([plain.layers, plain.shown, plain.placed], [null, null, cut.entries[0]]);
  assert.deepEqual(planDrawPicture("film", {}, 0.5), { layers: null, shown: null, placed: null });
});
