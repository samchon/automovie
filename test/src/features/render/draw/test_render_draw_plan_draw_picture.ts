import type {
  IAutoMoviePlaybackTimeline,
  IAutoMovieSequence,
} from "@automovie/interface";
import { AutoMovieRenderDraw } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/predicates";

/**
 * `AutoMovieRenderDraw.planPicture` decides which shots a drawn picture shows.
 *
 * Scenarios:
 *
 * 1. A subject with no sequence has no layers and no placed entry.
 * 2. Inside a lone live shot, there are no layers and the placed entry is that
 *    shot's.
 * 3. Inside a 0.5 s dissolve there are two layers, and without a way to place the
 *    outgoing shot the plan is refused; with one it is planned.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Selects the live entry and transition layers for a given film second or reports missing outgoing-shot placement.
 * @evidence contracts/development/testing.md#behavioral-verification Calls picture planning for no sequence, one live shot and a dissolve with or without shot-local placement.
 * @evidence contracts/development/testing.md#independent-expectations The fixture's sequence spans determine the lone entry or two visible layers. The dissolve can only admit the outgoing layer when its placement owner is available.
 */
export function test_render_draw_plan_draw_picture(): void {
  TestValidator.equals(
    "no sequence",
    AutoMovieRenderDraw.planPicture("hero", {}, 1),
    {
      layers: null,
      shown: null,
      placed: null,
    },
  );

  const sequence: IAutoMovieSequence = {
    id: "seq",
    name: "seq",
    fps: 24,
    shots: [
      { shot: "shot:a", trim: { start: 0, duration: 1 }, transition: null },
      {
        shot: "shot:b",
        trim: { start: 0, duration: 1.5 },
        transition: { kind: "crossDissolve", duration: 0.5 },
      },
    ],
  };
  const cut: IAutoMoviePlaybackTimeline = {
    entries: [
      { entry: 0, shot: "shot:a", start: 0, played: 1, offset: 0 },
      { entry: 1, shot: "shot:b", start: 0.5, played: 1.5, offset: 0 },
    ],
    runtime: 2,
  };
  const alone = AutoMovieRenderDraw.planPicture(
    "hero",
    { sequence, cut },
    0.25,
  );
  TestValidator.equals(
    "lone shot",
    [alone.layers, alone.shown, alone.placed?.shot],
    [null, null, "shot:a"],
  );
  TestValidator.error("outgoing cannot be placed", (): void => {
    AutoMovieRenderDraw.planPicture("hero", { sequence, cut }, 0.75);
  });
  const blended = AutoMovieRenderDraw.planPicture(
    "hero",
    { sequence, cut, seekShot: async (): Promise<void> => {} },
    0.75,
  );
  TestValidator.equals("two layers", blended.layers?.length, 2);
  TestValidator.predicate("a shown layer", blended.shown !== null);

  const mixed: AutoMovieRenderDraw.ILayerComposition | null =
    AutoMovieRenderDraw.composeLayers(blended.layers, blended.shown);
  TestValidator.equals(
    "a tied dissolve holds the outgoing slot before the shown live slot",
    [mixed?.beforeShown.map(({ slot }) => slot), mixed?.shown?.slot],
    [[0], 1],
  );
  TestValidator.predicate(
    "the compositor keeps both weights and outgoing first",
    mixed !== null &&
      mixed.layers.length === 2 &&
      mixed.layers[0]!.layer.shot === "shot:a" &&
      mixed.layers[1]!.layer.shot === "shot:b" &&
      nclose(mixed.layers[0]!.weight, 0.5, 1e-12) &&
      nclose(mixed.layers[1]!.weight, 0.5, 1e-12),
  );
  const fade: IAutoMovieSequence = {
    ...sequence,
    shots: [
      sequence.shots[0]!,
      { ...sequence.shots[1]!, transition: { kind: "fade", duration: 0.5 } },
    ],
  };
  const midpoint: AutoMovieRenderDraw.IPlanPicture =
    AutoMovieRenderDraw.planPicture(
      "hero",
      { sequence: fade, cut, seekShot: async (): Promise<void> => {} },
      0.75,
    );
  const clear: AutoMovieRenderDraw.ILayerComposition | null =
    AutoMovieRenderDraw.composeLayers(midpoint.layers, midpoint.shown);
  TestValidator.predicate(
    "fade midpoint keeps a placement and clears instead of holding a layer",
    midpoint.placed !== null &&
      clear !== null &&
      clear.layers.length === 0 &&
      clear.beforeShown.length === 0 &&
      clear.shown === null,
  );
  TestValidator.equals(
    "ordinary placement bypasses transition composition",
    AutoMovieRenderDraw.composeLayers(alone.layers, alone.shown),
    null,
  );
}
