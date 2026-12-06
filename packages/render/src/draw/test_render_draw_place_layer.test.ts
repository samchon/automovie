import type { IAutoMoviePlaybackTimeline } from "@automovie/interface";
import {
  AutoMovieRenderDraw,
  AutoMovieRenderDrawPlacement,
  AutoMovieRenderInspectionRequest,
  type IAutoMovieRenderDrawScene,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import { PerspectiveCamera, Scene } from "three";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { rejectsError } from "../../../../tooling/test-runner/src/support/archetypes/rejectsError";

/** All tested entries and seeks have exactly representable binary seconds. */
const CLOCK_TOLERANCE: number = 0;

/** The predecessor of 1 is one unit in the exponent -1 binade below it. */
const BEFORE_CUT: number = 1 - Number.EPSILON / 2;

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
 * 2. Without shot-local seeking, the previous layer holds at the last
 *    representable second before the cut. The next layer before its in-point
 *    holds at that in-point.
 * 3. An absent entry refuses rather than placing a different shot.
 * 4. Inspection reuses the picture's selected outgoing entry at the cut.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Uses the correct film or shot clock for each draw layer and reports an absent entry.
 * @evidence contracts/development/testing.md#behavioral-verification Calls layer placement at an in-point and cut, using available and unavailable shot-local readers. Inspects the cut with the picture's admitted entry and records the placement.
 * @evidence contracts/development/testing.md#independent-expectations The stated source start plus retimed play gives shot second four. The outgoing hold immediately precedes the cut, and an incoming hold uses its in-point. The inspection still uses shot second four when the picture names the outgoing shot at the cut.
 */
export async function test_render_draw_place_layer(): Promise<void> {
  const seeks: number[] = [];
  const shotSeeks: [string, number, number][] = [];
  const film: Pick<IAutoMovieRenderDrawScene, "cut" | "seek"> = {
    cut: CUT,
    seek: async (seconds: number): Promise<void> => {
      seeks.push(seconds);
    },
  };
  const byShot: Pick<IAutoMovieRenderDrawScene, "cut" | "seek" | "seekShot"> = {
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
  await AutoMovieRenderDraw.placeAutoMovieDrawLayer("layer", film, previous, 1);
  await AutoMovieRenderDraw.placeAutoMovieDrawLayer("layer", film, next, 0.5);
  TestValidator.predicate(
    "film-clock places and boundary holds",
    () =>
      seeks.length === 5 &&
      nclose(seeks[0]!, 0.25, CLOCK_TOLERANCE) &&
      nclose(seeks[1]!, 0.5, CLOCK_TOLERANCE) &&
      nclose(seeks[2]!, 1, CLOCK_TOLERANCE) &&
      nclose(seeks[3]!, BEFORE_CUT, CLOCK_TOLERANCE) &&
      nclose(seeks[4]!, 1, CLOCK_TOLERANCE),
  );
  TestValidator.predicate(
    "outgoing layer gets its own shot clock",
    () =>
      shotSeeks.length === 1 &&
      shotSeeks[0]![0] === "old" &&
      nclose(shotSeeks[0]![1], 4, CLOCK_TOLERANCE) &&
      nclose(shotSeeks[0]![2], 1, CLOCK_TOLERANCE),
  );
  TestValidator.predicate(
    "absent entry refuses",
    await rejectsError(
      () =>
        AutoMovieRenderDraw.placeAutoMovieDrawLayer(
          "layer",
          byShot,
          { entry: 2, shot: "missing" },
          1,
        ),
      "no sequence entry 2",
    ),
  );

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
    TestValidator.predicate(
      "inspection places the admitted outgoing entry on its own clock",
      selected !== undefined &&
        selected[0] === "old" &&
        nclose(selected[1], 4, CLOCK_TOLERANCE) &&
        nclose(selected[2], 1, CLOCK_TOLERANCE),
    );
  } finally {
    placement.restore();
  }
}
