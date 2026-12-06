import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderSelectPlacedChecksGripWindow } from "../../scene/IAutoMovieRenderSelectPlacedChecksGripWindow";
import { readGripExpected } from "./readGripExpected";

const transform: IAutoMovieRigidTransform = {
  position: { x: 1, y: 2, z: 3 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("readGripExpected", (): void => {
  test("returns a static grip's transform at any second", (): void => {
    const value: IAutoMovieRenderSelectPlacedChecksGripWindow.IStatic = {
      type: "static",
      transform,
    };
    assert.equal(readGripExpected(value, 0), transform);
    assert.equal(readGripExpected(value, 9), transform);
  });

  test("samples a moving grip at the asked second", (): void => {
    const seen: number[] = [];
    const value: IAutoMovieRenderSelectPlacedChecksGripWindow.ISampled = {
      type: "sampled",
      sample: (seconds: number): IAutoMovieRigidTransform => {
        seen.push(seconds);
        return transform;
      },
    };
    assert.equal(readGripExpected(value, 1.5), transform);
    assert.deepEqual(seen, [1.5]);
  });
});
