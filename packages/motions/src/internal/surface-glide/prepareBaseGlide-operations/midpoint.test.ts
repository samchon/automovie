import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { midpoint } from "./midpoint";

/** A turn of the given degrees about world up. */
function yaw(degrees: number): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    degrees,
  );
}

const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

describe("midpoint", () => {
  test("averages the positions and halves the turn between the rotations", () => {
    const a: IAutoMovieRigidTransform = {
      position: { x: -1, y: 0.2, z: 3 },
      rotation: yaw(10),
    };
    const b: IAutoMovieRigidTransform = {
      position: { x: 3, y: 0.6, z: -1 },
      rotation: yaw(70),
    };
    const mid: IAutoMovieRigidTransform = midpoint(a, b);
    assert.ok(vclose(mid.position, { x: 1, y: 0.4, z: 1 }));
    assert.ok(
      vclose(
        AutoMovieEngineQuaternion.rotateVector(mid.rotation, AHEAD),
        AutoMovieEngineQuaternion.rotateVector(yaw(40), AHEAD),
      ),
    );
  });

  test("is symmetric in its two ends", () => {
    const a: IAutoMovieRigidTransform = {
      position: { x: 0.5, y: 0, z: 0 },
      rotation: yaw(-30),
    };
    const b: IAutoMovieRigidTransform = {
      position: { x: 0, y: 1, z: 2 },
      rotation: yaw(50),
    };
    const ab: IAutoMovieRigidTransform = midpoint(a, b);
    const ba: IAutoMovieRigidTransform = midpoint(b, a);
    assert.ok(vclose(ab.position, ba.position));
    assert.ok(
      vclose(
        AutoMovieEngineQuaternion.rotateVector(ab.rotation, AHEAD),
        AutoMovieEngineQuaternion.rotateVector(ba.rotation, AHEAD),
      ),
    );
  });

  test("keeps a transform met at both ends", () => {
    const a: IAutoMovieRigidTransform = {
      position: { x: 1, y: 2, z: 3 },
      rotation: yaw(25),
    };
    const mid: IAutoMovieRigidTransform = midpoint(a, a);
    assert.ok(vclose(mid.position, a.position));
    assert.ok(
      vclose(
        AutoMovieEngineQuaternion.rotateVector(mid.rotation, AHEAD),
        AutoMovieEngineQuaternion.rotateVector(a.rotation, AHEAD),
      ),
    );
  });
});
