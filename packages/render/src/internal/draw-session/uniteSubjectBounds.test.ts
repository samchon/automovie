import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/IAutoMovieRenderViewerSubjectBounds";
import { uniteSubjectBounds } from "./uniteSubjectBounds";

describe("uniteSubjectBounds", (): void => {
  const a: IAutoMovieRenderViewerSubjectBounds = {
    min: { x: -1, y: 0, z: 2 },
    max: { x: 1, y: 1.8, z: 3 },
  };
  const b: IAutoMovieRenderViewerSubjectBounds = {
    min: { x: 0, y: -0.5, z: 1 },
    max: { x: 2, y: 1, z: 2.5 },
  };

  test("returns the present box when the other is absent, and null when both are", (): void => {
    assert.equal(uniteSubjectBounds(a, null), a);
    assert.equal(uniteSubjectBounds(null, b), b);
    assert.equal(uniteSubjectBounds(null, null), null);
  });

  test("takes the smallest box holding both on every axis", (): void => {
    assert.deepEqual(uniteSubjectBounds(a, b), {
      min: { x: -1, y: -0.5, z: 1 },
      max: { x: 2, y: 1.8, z: 3 },
    });
  });
});
