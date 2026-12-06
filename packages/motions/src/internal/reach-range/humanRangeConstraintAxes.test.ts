import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanRangeConstraintAxes } from "./humanRangeConstraintAxes";

describe("humanRangeConstraintAxes", () => {
  test("reads flexion, abduction and the plain twist", () => {
    const axes = humanRangeConstraintAxes({
      flexion: { min: -60, max: 180 },
      abduction: null,
      twist: { min: -90, max: 90 },
    } as IAutoMovieJointConstraint);
    assert.deepEqual(axes, {
      flexion: { minimum: -60, maximum: 180 },
      abduction: { minimum: 0, maximum: 0 },
      twist: { minimum: -90, maximum: 90 },
    });
  });

  test("prefers the swing-twist decomposition's twist when the joint has one", () => {
    const axes = humanRangeConstraintAxes({
      flexion: null,
      abduction: null,
      twist: { min: -10, max: 10 },
      swingTwist: { twist: { min: -45, max: 70 } },
    } as unknown as IAutoMovieJointConstraint);
    assert.deepEqual(axes.twist, { minimum: -45, maximum: 70 });
  });
});
