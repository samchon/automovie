import { createStatedProduction } from "../test/engine/createStatedProduction";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMoviePlaybackTimeline } from "@automovie/interface";
import {
  AutoMovieRenderDraw,
  AutoMovieRenderDrawPlacement,
  AutoMovieRenderInspectionRequest,
  type IAutoMovieRenderDrawScene,
} from "../../index";
import { PerspectiveCamera, Scene } from "three";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { prepareDrawPicture } from "./prepareDrawPicture";

test("a prepared blend keeps distinct occurrences with identical shot clocks", async () => {
  const placed: (string | undefined)[] = [];
  const scene: Pick<IAutoMovieRenderDrawScene, "production" | "seek" | "seekShot"> = {
    production: createStatedProduction({
      duration: 3, shots: ["same", "same", "same"],
      seconds: { 1: { live: 2, layers: [[1, 0.5, 0.75], [2, 0.5, 0.25]], shown: 1 } },
    }),
    seek: async () => { placed.push("live"); },
    seekShot: async (_shot, _time, _seconds, entryId) => { placed.push(entryId); },
  };
  const { plan, place } = prepareDrawPicture("repeat", scene, 1);
  for (const layer of plan.layers!) await place(layer, 1);
  assert.deepEqual(placed, ["play-1", "live"]);
});

/** A hard cut at second 1 with a doubled playback rate on the first entry. */
const CUT: IAutoMoviePlaybackTimeline = {
  entries: [
    { entry: 0, shot: "old", start: 0, played: 1, offset: 2, playbackRate: 2 },
    { entry: 1, shot: "next", start: 1, played: 1, offset: 0.25 },
  ],
  runtime: 2,
};

/**
 * The draw layer chooses its own entry's clock before delegating placement.
 *
 * Scenarios:
 *
 * 1. A live layer seeks by output time, including at its in-point. At the cut the
 *    previous layer is placed at its shot time 2 + 1 times 2 = 4.
 * 2. A shot that cannot be placed is replaced by the second of the film and named
 *    on the scene: without shot-local seeking, without a production, and for an
 *    entry that the edit does not have.
 * 3. Inspection reuses the picture's selected outgoing entry at the cut.
 *
 */
test("places each layer on its own entry's clock before delegating", async (): Promise<void> => {
  const seeks: number[] = [];
  const entries: (string | undefined)[] = [];
  const shotSeeks: [string, number, number][] = [];
  const film: Pick<IAutoMovieRenderDrawScene, "production" | "cut" | "seek"> = {
    cut: CUT,
    production: createStatedProduction({
      duration: 2,
      shots: ["old", "next"],
      seconds: { 0.5: { live: 0, layers: [[0, 3, 1]] }, 1: { live: 1, layers: [[1, 0.25, 1]] } },
      handles: { "play-0@1": 4 },
    }),
    seek: async (seconds: number): Promise<void> => {
      seeks.push(seconds);
    },
  };
  const byShot: Pick<IAutoMovieRenderDrawScene, "production" | "cut" | "seek" | "seekShot"> = {
    ...film,
    seekShot: async (
      shot: string,
      local: number,
      output: number,
      entryId?: string,
    ): Promise<void> => {
      entries.push(entryId);
      shotSeeks.push([shot, local, output]);
    },
  };
  const previous: { entry: number; shot: string } = { entry: 0, shot: "old" };
  const next: { entry: number; shot: string } = { entry: 1, shot: "next" };

  await AutoMovieRenderDraw.placeAutoMovieDrawLayer(
    "layer",
    byShot,
    null,
    0.25,
  );
  await AutoMovieRenderDraw.placeAutoMovieDrawLayer(
    "layer",
    byShot,
    previous,
    0.5,
  );
  await AutoMovieRenderDraw.placeAutoMovieDrawLayer("layer", byShot, next, 1);
  await AutoMovieRenderDraw.placeAutoMovieDrawLayer(
    "layer",
    byShot,
    previous,
    1,
  );

  assert.deepEqual(seeks, [0.25, 0.5, 1]);
  assert.deepEqual(shotSeeks, [["old", 4, 1]]);
  const missing: { entry: number; shot: string } = { entry: 2, shot: "missing" };
  for (const [supplied, layer, second] of [
    [{ seek: film.seek }, previous, 0.5], [film, previous, 1], [film, next, 0.5], [byShot, missing, 1],
  ] as const) {
    const scene: Scene = new Scene();
    seeks.length = 0;
    await AutoMovieRenderDraw.placeAutoMovieDrawLayer("layer", { ...supplied, scene }, layer, second);
    assert.deepEqual(seeks, [second]);
    assert.deepEqual(readDrawFaults(scene).map(({ code, about }) => [code, about]), [["shot-unplaced", layer.shot]]);
  }
  assert.equal(shotSeeks.length, 1);

  const subject: IAutoMovieRenderDrawScene = {
    ...byShot,
    scene: new Scene(),
    camera: new PerspectiveCamera(),
    durationSeconds: 2,
    fps: 1,
    width: 16,
    height: 16,
    dispose: (): void => {},
  };
  const placement: AutoMovieRenderDrawPlacement = new AutoMovieRenderDrawPlacement(
    "layer",
    subject,
    { localClippingEnabled: false },
  );
  try {
    await placement.inspect(
      AutoMovieRenderInspectionRequest.parseRequest(() => undefined),
      1,
      undefined,
      undefined,
      previous,
    );
    assert.deepEqual(shotSeeks[1], ["old", 4, 1]);
    assert.deepEqual(entries, ["play-0", "play-0"]);
  } finally {
    placement.restore();
  }
});
