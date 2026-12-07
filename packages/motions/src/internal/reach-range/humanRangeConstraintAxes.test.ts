import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointConstraint } from "@automovie/interface";


import { humanRangeConstraintAxes } from "./humanRangeConstraintAxes";

describe("humanRangeConstraintAxes", () => {
  test("reads flexion, abduction and the plain twist", () => {
    const constraint: IAutoMovieJointConstraint = {
      flexion: { min: -60, max: 180 },
      abduction: null,
      twist: { min: -90, max: 90 },
    };
    const axes = humanRangeConstraintAxes(constraint);
    assert.deepEqual(axes, {
      flexion: { minimum: -60, maximum: 180 },
      abduction: { minimum: 0, maximum: 0 },
      twist: { minimum: -90, maximum: 90 },
    });
  });

  test("prefers the swing-twist decomposition's twist when the joint has one", () => {
    const constraint: IAutoMovieJointConstraint = {
      flexion: null,
      abduction: null,
      twist: { min: -10, max: 10 },
      swingTwist: { twist: { min: -45, max: 70 } },
    };
    const axes = humanRangeConstraintAxes(constraint);
    assert.deepEqual(axes.twist, { minimum: -45, maximum: 70 });
  });
});
