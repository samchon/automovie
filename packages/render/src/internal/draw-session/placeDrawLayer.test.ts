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

import { nclose } from "@automovie/config";

import { readDrawFaults } from "../draw-faults/readDrawFaults";

/** All tested entries and seeks have exactly representable binary seconds. */
const CLOCK_TOLERANCE: number = 0;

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
    ): Promise<void> => {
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

  assert.ok(
      seeks.length === 3 &&
      nclose(seeks[0]!, 0.25, CLOCK_TOLERANCE) &&
      nclose(seeks[1]!, 0.5, CLOCK_TOLERANCE) &&
      nclose(seeks[2]!, 1, CLOCK_TOLERANCE),
  );
  assert.ok(
      shotSeeks.length === 1 &&
      shotSeeks[0]![0] === "old" &&
      nclose(shotSeeks[0]![1], 4, CLOCK_TOLERANCE) &&
      nclose(shotSeeks[0]![2], 1, CLOCK_TOLERANCE),
  );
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
    const selected: [string, number, number] | undefined = shotSeeks[1];
    assert.ok(selected !== undefined &&
        selected[0] === "old" &&
        nclose(selected[1], 4, CLOCK_TOLERANCE) &&
        nclose(selected[2], 1, CLOCK_TOLERANCE),
    );
  } finally {
    placement.restore();
  }
});
