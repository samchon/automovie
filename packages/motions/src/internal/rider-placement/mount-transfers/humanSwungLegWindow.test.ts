import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standingPerformanceState } from "../../test/motions/standingPerformanceState";
import type { IHumanSwungLegKeys } from "./IHumanSwungLegKeys";
import { humanSwungLegWindow } from "./humanSwungLegWindow";

test("a pinned hip keeps its release and reads a free landing once", async (): Promise<void> => {
  const { context }: standingPerformanceState.IResult = await standingPerformanceState();
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  let landings: number = 0;
  const keys: IHumanSwungLegKeys | null = humanSwungLegWindow(
    context.body,
    "left",
    (t: number): IAutoMovieMotionHumanPosture => {
      if (t === 1) ++landings;
      return {
        ...posture,
        limbs: {},
        joints: {
          ...posture.joints,
          leftUpperLeg: [t === 0 ? 180 : 10, 0, 0],
        },
      };
    },
    [0, 1],
  );
  assert.ok(keys !== null);
  assert.equal(keys.start, 0);
  assert.equal(keys.end, 1);
  assert.equal(landings, 1);
});
