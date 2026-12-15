import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { retryTouchArm } from "./retryTouchArm";
import { touchLegAlternatives } from "./touchLegAlternatives";

interface ITrial extends Pick<IAutoMovieMotionHumanReach.IArm, "side" | "elbow"> {
  path: string;
}

test("the touch planner stops at each accepted path and reuses stages for elbow trials", (): void => {
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side: "right", surface: "indexTip" },
    target: { type: "root" },
    freedom: { type: "cone", axis: { x: 0, y: 1, z: 0 }, from: 0, to: 65 },
  };
  const legs: ReturnType<typeof touchLegAlternatives> = touchLegAlternatives(2, 1, true, true);
  const nominal: ITrial = { side: "right", path: "straight 2/2" };
  for (const pointing of [true, false]) {
    const paths: string[] = [
      ...(pointing ? ["turned 1/1", "turned 2/2"] : []),
      "straight 1/2", "straight 2/1", "straight 1/1",
    ];
    for (const free of [true, false]) {
      const trials: string[] = free
        ? [...paths, "straight 2/2 level", "straight 1/1 level"]
        : paths;
      // Include a complete refusal as well as every possible early exit.
      for (let stop: number = 0; stop <= trials.length; ++stop) {
        const built: string[] = [];
        const submitted: string[] = [];
        const accepted: string | undefined = retryTouchArm(
          nominal, goal, pointing, legs, free ? { type: "level" } : undefined,
          (
            side: AutoMovieHumanSide,
            target: IAutoMovieMotionHumanEffectorGoal,
            approach: number = 2,
            retreat: number = 2,
          ): ITrial => {
            const path: string = `${target.offset ? "turned" : "straight"} ${approach}/${retreat}`;
            built.push(path);
            return { side, path };
          },
          (_label: string, arm: ITrial): string | undefined => {
            const key: string = arm.path + (arm.elbow ? " " + arm.elbow.type : "");
            submitted.push(key);
            return submitted.length === stop + 1 ? key : undefined;
          },
        );
        assert.equal(accepted, trials[stop]);
        assert.deepEqual(submitted, trials.slice(0, stop + 1));
        assert.deepEqual(built, paths.slice(0, stop + 1));
      }
    }
  }
});
