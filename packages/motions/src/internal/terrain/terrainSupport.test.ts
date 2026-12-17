import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { SUPPORT_CUTS } from "./SUPPORT_CUTS";
import { terrainSupport } from "./terrainSupport";

describe("terrainSupport fitted steps", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("feet-only stances yield both arms and the head to overlays", (): void => {
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams> =
      motionActionContext(body, {
        stances: [{
          contacts: [
            { part: "leftFoot", kind: "bear" },
            { part: "rightFoot", kind: "bear" },
          ],
          duration: 1,
        }],
      });
    const supported: IAutoMovieMotionHumanPrepared = requireMotionValue(terrainSupport(context));
    assert.equal(supported.family, "support");
    assert.equal(supported.interrupts, SUPPORT_CUTS);
    assert.deepEqual(
      [...(supported.yields ?? [])].sort(),
      ["head", "leftArm", "leftHand", "rightArm", "rightHand"],
    );
  });
});
