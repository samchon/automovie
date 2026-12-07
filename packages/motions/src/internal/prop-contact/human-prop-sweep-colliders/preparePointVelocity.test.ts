import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { preparePointVelocity } from "./preparePointVelocity";

describe("preparePointVelocity", () => {
  test("recovers linear translation velocity and omega x r tangential velocity on a rotating rigid frame", () => {
    const translating = preparePointVelocity(
      (t: number): IAutoMovieRigidTransform => ({
        position: { x: 3 * t, y: -1.5 * t, z: 2 * t },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      }),
    );
    assert.ok(
      vclose(
        translating({ x: 0.4, y: 1.2, z: -0.3 }, 0.5),
        { x: 3, y: -1.5, z: 2 },
        1e-8,
      ),
    );

    const omegaRadPerSec: number = 2;
    const degPerSec: number = (omegaRadPerSec * 180) / Math.PI;
    const rotating = preparePointVelocity(
      (t: number): IAutoMovieRigidTransform => ({
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
          x: 0,
          y: 1,
          z: 0,
        })(degPerSec * t),
      }),
    );
    const pointAtZero: IAutoMovieVector3 = { x: 1, y: 0.5, z: 0 };
    assert.ok(vclose(rotating(pointAtZero, 0), { x: 0, y: 0, z: -2 }, 1e-8));
  });
});
