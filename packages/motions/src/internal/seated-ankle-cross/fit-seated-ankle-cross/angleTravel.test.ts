import type { IAutoMovieJointPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { angleTravel } from "./angleTravel";

describe("angleTravel", () => {
  function pose(flexion: number | null, abduction: number | null = null, twist: number | null = null): IAutoMovieJointPose {
    return { bone: "rightUpperLeg", flexion, abduction, twist };
  }

  test("sums the absolute change of flexion, abduction and twist", () => {
    const a: IAutoMovieJointPose = pose(10, -5, 2);
    const b: IAutoMovieJointPose = pose(4, 5);
    // |10 - 4| + |-5 - 5| + |2 - 0| = 6 + 10 + 2.
    assert.equal(angleTravel(a, b), 18);
    assert.equal(angleTravel(b, a), 18);
  });

  test("reads a null axis as zero and two equal poses as no travel", () => {
    assert.equal(angleTravel(pose(null), pose(null)), 0);
    assert.equal(angleTravel(pose(-30), pose(null)), 30);
    const same: IAutoMovieJointPose = pose(12.5, 3, -7);
    assert.equal(angleTravel(same, { ...same }), 0);
  });
});
