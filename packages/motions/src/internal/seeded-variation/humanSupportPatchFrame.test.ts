import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanSupportPatchFrame } from "./humanSupportPatchFrame";

describe("humanSupportPatchFrame", async () => {
  const body = await humanFixtureBody("m-average");
  // `humanSupportPatchFrame` reads only the window's part and region.
  function window(
    part: IAutoMovieMotionHumanContactWindow["part"],
    region?: IAutoMovieMotionHumanContactWindow["region"],
  ): IAutoMovieMotionHumanContactWindow {
    return {
      part,
      kind: "bear",
      start: 0,
      end: 1,
      support: {} as IAutoMovieMotionHumanContactWindow["support"],
      ...(region === undefined ? {} : { region }),
    };
  }

  test("reads a part's default contact region", () => {
    const { regions } = body.surfaces;
    assert.equal(humanSupportPatchFrame(body, window("leftFoot")), regions.soleLeft);
    assert.equal(humanSupportPatchFrame(body, window("rightHand")), regions.palmRight);
    assert.equal(humanSupportPatchFrame(body, window("leftLowerLeg")), regions.kneeLeft);
  });

  test("reads the region a window names over its part's", () => {
    assert.equal(
      humanSupportPatchFrame(body, window("leftLowerArm", "palmLeft")),
      body.surfaces.regions.palmLeft,
    );
  });
});
