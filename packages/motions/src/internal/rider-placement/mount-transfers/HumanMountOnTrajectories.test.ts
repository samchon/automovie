import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standingPerformanceState } from "../../test/motions/standingPerformanceState";
import { HumanMountOnTrajectories } from "./HumanMountOnTrajectories";
import { prepareSeatedPalms } from "./prepareSeatedPalms";

test("both mount arms share each thigh station and still refuse a swept thumb collision", async (): Promise<void> => {
  const { context }: standingPerformanceState.IResult = await standingPerformanceState();
  const { body, entry } = context;
  const palms: ReturnType<typeof prepareSeatedPalms> =
    prepareSeatedPalms(body, entry.posture);
  const contacts: number[] = [];
  let instant: number = 0;
  // Holding the legs straight obstructs the reach to the lap.
  const result: ReturnType<typeof HumanMountOnTrajectories> =
    HumanMountOnTrajectories({
      body,
      pose: entry.pose,
      plan: {
        posture(t: number): IAutoMovieMotionHumanPosture {
          instant = t;
          return entry.posture;
        },
        events: [],
        contacts: [],
        end: 3,
      },
      duration: 3,
      climb: 2,
      materialSeat: true,
      swing: () => null,
      tempo: 1,
      palms: {
        ...palms,
        left: {
          ...palms.left,
          skin(thigh: IAutoMovieResolvedBone): IAutoMovieVector3 {
            contacts.push(instant);
            return palms.left.skin(thigh);
          },
        },
      },
    });
  assert.ok(!result.success);
  assert.ok(result.errors.some(({ reason }) => reason.includes("leftThumbDistal") && reason.includes("leftUpperLeg")));
  assert.ok(contacts.some((t: number): boolean => t > 0 && t < 2));
  assert.equal(contacts.length, new Set(contacts).size);
});
