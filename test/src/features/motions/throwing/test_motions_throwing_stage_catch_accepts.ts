import type { IAutoMovieMotionHumanInterruptRow } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { gesture } from "../../../../../packages/motions/src/everyday/internal/gesture";
import { HumanSegmentCut } from "../../../../../packages/motions/src/perform/internal/HumanSegmentCut";
import { stageCatch } from "../../../../../packages/motions/src/throwing/internal/stageCatch";
import { nclose } from "../../internal/nclose";
import { observeThrownValue } from "../../internal/observeThrownValue";

/**
 * A staged catch breaks off the receiver's call for the ball, or its look at
 * the ball, at any point: the shoot-around forward raises a hand, and the catch
 * synced to the pass starts while that gesture still runs.
 *
 * Scenarios:
 *
 * 1. Without the catch's `accepts`, a gesture cut into `stageCatch` at 0.709 of
 *    itself is refused with `cut` ("legal windows into stageCatch: none
 *    declared"): the refusal the shoot-around take hit on HEAD.
 * 2. With `stageCatch.accepts`, the same cut is admitted as an inertialized entry
 *    at the catch's start with the reaction blend (0.1 s); a look cut into the
 *    catch is admitted the same way.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the scene's gesture, the cut share and the admitted blend.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the performance's own cut admission with the shipped gesture law and the shipped catch's declaration.
 * @evidence contracts/development/testing.md#independent-expectations The refused share and message come from the take's report; the admitted row is the whole-window inertialized entry with the declared 0.1 s blend.
 */
export function test_motions_throwing_stage_catch_accepts(): void {
  const previous: HumanSegmentCut.IPrevious = {
    name: "gesture",
    start: 0,
    end: 1,
    plan: { duration: 1, events: [] },
    law: gesture,
  };
  const before: HumanSegmentCut.IBefore = { end: 1 };

  // 1. The refusal without the catch's acceptance.
  const refused: unknown = observeThrownValue(() =>
    HumanSegmentCut.row(
      "fen",
      previous,
      before,
      "stageCatch",
      0.709,
      {},
      "catchObject",
    ),
  ).error;
  TestValidator.predicate(
    "a gesture cut into a catch that accepts nothing is refused",
    refused instanceof AutoMovieMotionHumanRefusal &&
      refused.kind === "cut" &&
      refused.reason.includes("none declared"),
  );

  // 2. The catch's acceptance.
  const admitted: IAutoMovieMotionHumanInterruptRow | undefined =
    HumanSegmentCut.row(
      "fen",
      previous,
      before,
      "stageCatch",
      0.709,
      stageCatch.accepts,
      stageCatch.family,
    );
  const looked: IAutoMovieMotionHumanInterruptRow | undefined =
    HumanSegmentCut.row(
      "fen",
      { ...previous, name: "look" },
      before,
      "stageCatch",
      0.4,
      stageCatch.accepts,
      stageCatch.family,
    );
  TestValidator.predicate(
    "the catch admits a gesture or a look cut into it at the reaction blend",
    [admitted, looked].every(
      (row: IAutoMovieMotionHumanInterruptRow | undefined): boolean =>
        row !== undefined &&
        row.kind === "inertialize" &&
        row.entry === 0 &&
        nclose(row.blend ?? -1, 0.1, 1e-12),
    ),
  );
}
