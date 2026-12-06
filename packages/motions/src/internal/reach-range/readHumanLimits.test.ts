import type { IAutoMovieBone, IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { readHumanLimits } from "./readHumanLimits";

describe("readHumanLimits", () => {
  test("reads clinical ranges from the first constrained occurrence of each bone", async () => {
    const body = await humanFixtureBody("m-average");
    const base = motionActionContext(body, {});
    const hipsTemplate: IAutoMovieBone = base.body.skeleton.bones.find(
      (b) => b.bone === "hips",
    )!;
    const firstNeck: IAutoMovieBone = {
      ...hipsTemplate,
      name: "neckPrimary",
      bone: "neck",
      constraint: {
        flexion: { min: -35, max: 45 },
        abduction: { min: -25, max: 25 },
        twist: { min: -60, max: 60 },
      },
    };
    const duplicateNeck: IAutoMovieBone = {
      ...hipsTemplate,
      name: "neckDuplicate",
      bone: "neck",
      constraint: {
        flexion: { min: -10, max: 10 },
        abduction: { min: -5, max: 5 },
        twist: { min: -15, max: 15 },
      },
    };
    const unconstrainedEye: IAutoMovieBone = {
      ...hipsTemplate,
      name: "leftEyeBone",
      bone: "leftEye",
      constraint: undefined,
    };
    const customContext: IAutoMovieMotionHumanActionContext = {
      ...base,
      body: {
        ...base.body,
        skeleton: {
          ...base.body.skeleton,
          bones: [firstNeck, duplicateNeck, unconstrainedEye],
        },
      },
    };

    const limits = readHumanLimits(customContext);
    assert.deepEqual(limits.joints.neck, {
      flexion: { minimum: -35, maximum: 45 },
      abduction: { minimum: -25, maximum: 25 },
      twist: { minimum: -60, maximum: 60 },
    });
  });
});
