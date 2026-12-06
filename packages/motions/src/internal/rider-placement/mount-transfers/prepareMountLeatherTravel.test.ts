import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMountLeatherTravel } from "./prepareMountLeatherTravel";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const LEVEL: IAutoMovieRigidTransform = {
  position: { x: 4, y: 0, z: -2 },
  rotation: IDENTITY,
};

/** A leather slider whose +X runs down at `degrees` from plumb, about +Z. */
function leather(
  degrees: number,
  travel: number,
  reverse: number,
): IAutoMovieAffordance {
  // The +X axis turned onto -Y, then `degrees` back towards +X.
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0,
    y: 0,
    z: 1,
  })(-90 + degrees);
  return {
    id: "leftStirrupLeather",
    kind: "slider",
    frame: {
      translation: { x: 0.2, y: 1.1, z: 0 },
      rotation,
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
    travel,
    reverse,
  };
}

describe("prepareMountLeatherTravel", () => {
  test("lowers a plumb leather's tread by the tread's height over the ankle", () => {
    // Tread 0.95 m, ankle 0.90 m: 0.05 m of travel along a plumb run.
    assert.ok(
      Math.abs(prepareMountLeatherTravel(leather(0, 0.2, 0.2), LEVEL, 0.95, 0.9) - 0.05) <= 1e-12,
    );
    // An ankle above the tread shortens the leather.
    assert.ok(
      Math.abs(prepareMountLeatherTravel(leather(0, 0.2, 0.2), LEVEL, 0.9, 0.97) + 0.07) <= 1e-12,
    );
  });

  test("lengthens an inclined run by the drop over the cosine of its slope", () => {
    // A run 30 degrees off plumb lowers the tread cos(30) m per metre, so a
    // 0.06 m drop takes 0.06 / cos(30) of travel.
    assert.ok(
      Math.abs(
        prepareMountLeatherTravel(leather(30, 0.2, 0.2), LEVEL, 1, 0.94) -
          0.06 / Math.cos(Math.PI / 6),
      ) <= 1e-12,
    );
  });

  test("reads the run's slope in the world, through the mount's pose", () => {
    // A mount pitched 30 degrees about +X tilts a plumb run by as much.
    const pitched: IAutoMovieRigidTransform = {
      position: LEVEL.position,
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(30),
    };
    assert.ok(
      Math.abs(
        prepareMountLeatherTravel(leather(0, 0.2, 0.2), pitched, 1, 0.94) -
          0.06 / Math.cos(Math.PI / 6),
      ) <= 1e-12,
    );
    // A yaw leaves the vertical untouched.
    const turned: IAutoMovieRigidTransform = {
      position: LEVEL.position,
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(70),
    };
    assert.ok(
      Math.abs(prepareMountLeatherTravel(leather(0, 0.2, 0.2), turned, 1, 0.94) - 0.06) <= 1e-12,
    );
  });

  test("keeps the travel within the leather's range", () => {
    assert.equal(prepareMountLeatherTravel(leather(0, 0.1, 0.05), LEVEL, 1.5, 1), 0.1);
    assert.equal(prepareMountLeatherTravel(leather(0, 0.1, 0.05), LEVEL, 1, 1.5), -0.05);
    // A leather with no reverse travel never shortens.
    const { id, kind, frame, extent }: IAutoMovieAffordance = leather(0, 0.1, 0);
    const fixed: IAutoMovieAffordance = { id, kind, frame, extent, travel: 0.1 };
    assert.equal(Math.abs(prepareMountLeatherTravel(fixed, LEVEL, 1, 1.5)), 0);
  });

  test("leaves a tread already at the ankle where it hangs", () => {
    assert.equal(Math.abs(prepareMountLeatherTravel(leather(20, 0.1, 0.1), LEVEL, 0.92, 0.92)), 0);
  });
});
