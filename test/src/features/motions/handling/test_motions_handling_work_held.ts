import type { IAutoMovieMotionHumanHeldWork } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { admitHeldWork } from "../../../../../packages/motions/src/handling/internal/admitHeldWork";

/**
 * `admitHeldWork`, the admission of `workHeld.plan`: a held work drives an
 * articulation, moves the prop or takes another, over a positive duration.
 *
 * Scenarios:
 *
 * 1. A work that only moves the prop, or only takes one, over 1 s is admitted.
 * 2. An empty drive list is refused on `drive`.
 * 3. A move requires a positive duration.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines a positive-duration work operation with at least one drive, move or take.
 * @evidence contracts/development/testing.md#behavioral-verification Calls admission with move-only and take-only work and submits absent or empty work and a zero-duration move.
 * @evidence contracts/development/testing.md#independent-expectations The valid operations independently satisfy the content requirement. Empty declarations report `drive`, and duration zero reports `duration`.
 */
export function test_motions_handling_work_held(): void {
  const at: IAutoMovieMotionHumanHeldWork.IPlace = {
    out: 0,
    up: 0.3,
    forward: 0.4,
  };
  const take: IAutoMovieMotionHumanHeldWork.IMount = {
    prop: "morsel",
    point: "tips",
  };
  function refused(
    params: Parameters<typeof admitHeldWork>[0],
  ): AutoMovieMotionHumanRefusal["axis"] | undefined {
    try {
      admitHeldWork(params);
      return undefined;
    } catch (error: unknown) {
      return error instanceof AutoMovieMotionHumanRefusal
        ? error.axis
        : undefined;
    }
  }
  TestValidator.equals(
    "a work admits with something to do over a positive duration",
    [
      refused({ prop: "tool", at, duration: 1 }),
      refused({ prop: "tool", take, duration: 1 }),
      refused({ prop: "tool", drive: [], duration: 1 }),
      refused({ prop: "tool", at, duration: 0 }),
    ],
    [undefined, undefined, "drive", "duration"],
  );

  const tool: string = "tool";
  const drive: readonly IAutoMovieMotionHumanHeldWork.IDrive[] = [
    { articulation: "runner", to: 0.1 },
  ];
  const moved: IAutoMovieMotionHumanHeldWork.Work = admitHeldWork({
    prop: tool,
    at,
    drive,
    duration: 1,
  });
  const taken: IAutoMovieMotionHumanHeldWork.Work = admitHeldWork({
    prop: tool,
    take,
    drive,
    duration: 1,
  });
  TestValidator.predicate(
    "saved single wrist goals retain a simultaneous articulation drive",
    moved.type === "place" &&
      moved.at === at &&
      moved.drive === drive &&
      taken.type === "take" &&
      taken.take === take &&
      taken.drive === drive,
  );
}
