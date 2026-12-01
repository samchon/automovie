import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTargetGridGrid,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { AutoMovieMotionHumanTargetGrid } from "../../../../../packages/motions/src/compose/internal/AutoMovieMotionHumanTargetGrid";
import { humanFixture } from "../../internal/fixtures/humanFixture";
import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";

/**
 * Check the target place's authored coordinate source against the same body
 * measure on each side.
 *
 * Scenarios:
 *
 * 1. Resolve a named place, a height/lateral/distance grid and saved inputs.
 * 2. Apply a nudge in arm lengths, blend two bases with the same facing, and
 *    retain an explicit share record.
 * 3. Reject blending two different facings.
 */
export async function test_motions_compose_human_target_grid(): Promise<void> {
  const { measure } = await humanFixture("m-average");
  const body: Pick<IAutoMovieMotionHumanBody, "measure"> = { measure };
  const grid: IAutoMovieMotionHumanTargetGridGrid = {
    height: "chest",
    lateral: "shoulder",
    distance: "near",
  };
  const chest: number = measure.chestHeight / measure.stature;
  const arm: number = measure.upperArm + measure.forearm;
  const left: IAutoMovieMotionHumanTarget.IDefault =
    AutoMovieMotionHumanTargetGrid.place(body, "left", {
      ...grid,
      type: "grid",
    });
  const right: IAutoMovieMotionHumanTarget.IDefault =
    AutoMovieMotionHumanTargetGrid.place(body, "right", grid);
  const named: IAutoMovieMotionHumanTarget.IDefault =
    AutoMovieMotionHumanTargetGrid.place(body, "left", {
      type: "named",
      name: "ahead",
    });
  TestValidator.predicate(
    "grid coordinates mirror and a name keeps its proportions",
    nclose(left.height, chest, 1e-12) &&
      nclose(left.range, 0.25, 1e-12) &&
      nclose(left.lateral ?? 0, 1, 1e-12) &&
      nclose(right.height, chest, 1e-12) &&
      nclose(right.range, 0.25, 1e-12) &&
      nclose(right.lateral ?? 0, -1, 1e-12) &&
      named.facing === "performer" &&
      nclose(named.height, 0.72, 1e-12) &&
      nclose(named.range, 0.8, 1e-12),
  );
  const nudge: IAutoMovieMotionHumanTarget.IDefault =
    AutoMovieMotionHumanTargetGrid.place(body, "right", {
      type: "nudged",
      at: { ...grid, type: "grid" },
      nudge: { forward: 0.2, out: 0.1, up: 0.15 },
    });
  const between: IAutoMovieMotionHumanTarget.IDefault =
    AutoMovieMotionHumanTargetGrid.place(body, "left", {
      type: "between",
      between: ["ahead", { ...grid, type: "grid" }],
      share: 0.25,
      nudge: { forward: 0.1 },
    });
  const explicit: IAutoMovieMotionHumanTarget.IDefault = {
    height: 0.6,
    range: 0.5,
    facing: "up",
  };
  TestValidator.predicate(
    "the nested bases determine the nudge and blend",
    nclose(nudge.height, chest + (0.15 * arm) / measure.stature, 1e-12) &&
      nclose(nudge.range, 0.45, 1e-12) &&
      nclose(
        nudge.lateral ?? 0,
        -1 - (0.1 * arm) / measure.shoulderHalfWidth,
        1e-12,
      ) &&
      between.facing === "performer" &&
      nclose(between.height, 0.75 * 0.72 + 0.25 * chest, 1e-12) &&
      nclose(between.range, 0.75 * 0.8 + 0.25 * 0.25 + 0.1, 1e-12) &&
      AutoMovieMotionHumanTargetGrid.place(body, "left", {
        explicit,
        source: "score",
      }) === explicit,
  );
  TestValidator.predicate(
    "a blend cannot join two facings",
    throwsError(
      () =>
        AutoMovieMotionHumanTargetGrid.place(body, "left", {
          between: ["ahead", "desk"],
          share: 0.5,
        }),
      "two facings",
    ),
  );
}
