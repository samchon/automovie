import type { IAutoMovieRigLocalTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateRigLocal } from "./validateRigLocal";

function local(translation: number[], rotation: number[]): IAutoMovieRigLocalTransform {
  return { translation, rotation } as unknown as IAutoMovieRigLocalTransform;
}

describe("validateRigLocal", (): void => {
  test("admits a translation triple with a unit quaternion", (): void => {
    validateRigLocal(local([0, 1, 2], [0, 0, 0, 1]), "hips");
    validateRigLocal(local([0, 0, 0], [0.5, 0.5, 0.5, 0.5]), "hips");
  });

  test("refuses a wrong length or a non-unit quaternion, naming the rig local", (): void => {
    assert.throws(() => validateRigLocal(local([0, 1], [0, 0, 0, 1]), "hips"), /Invalid rig local "hips"/);
    assert.throws(() => validateRigLocal(local([0, 1, 2], [0, 0, 1]), "spine"), /"spine"/);
    assert.throws(() => validateRigLocal(local([0, 1, 2], [0, 0, 0, 2]), "neck"), /"neck"/);
  });
});
