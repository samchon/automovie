import { AutoMovieEngineBoneIndex, AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { weld } from "./weld";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
/** A quarter turn about +y, carrying +z to +x. */
const QUARTER: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

function shape(id: string, position: IAutoMovieVector3): IAutoMoviePhysicalShape {
  return {
    id,
    material: "skin",
    kind: "sphere",
    radius: 0.03,
    transform: { position, rotation: IDENTITY },
  } as IAutoMoviePhysicalShape;
}

function segment(
  bone: string,
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  mass: number,
  shapes: IAutoMoviePhysicalShape[],
): IAutoMoviePhysicalSegment {
  return {
    bone,
    mass,
    centerOfMass: { x: 0, y: 0, z: 0 },
    inertia: { x: 0.01 * mass, y: 0.02 * mass, z: 0.01 * mass },
    inertiaRotation: IDENTITY,
    neutral: { position, rotation },
    shapes,
  } as unknown as IAutoMoviePhysicalSegment;
}

function near(a: IAutoMovieVector3, b: IAutoMovieVector3, label: string): void {
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-12, `${label}: ${JSON.stringify(a)}`);
}

describe("weld", () => {
  test("returns a segment without riders as it is, its colliders its own", () => {
    const arm = segment("leftLowerArm", { x: 0, y: 1, z: 0 }, IDENTITY, 1.2, [
      shape("a", { x: 0, y: 0, z: 0 }),
      shape("b", { x: 0, y: 0.1, z: 0 }),
    ]);
    const welded = weld(arm, []);
    assert.equal(welded.segment, arm);
    assert.deepEqual(welded.riders, [-1, -1]);
  });

  test("welds a rider's mass and colliders in the carrier's frame at the neutral pose", () => {
    const arm = segment("leftLowerArm", { x: 0, y: 1, z: 0 }, QUARTER, 2, [
      shape("forearm", { x: 0, y: 0, z: 0 }),
    ]);
    // The hand sits 0.25 m along world +x from the forearm: local +z.
    const hand = segment("leftHand", { x: 0.25, y: 1, z: 0 }, QUARTER, 0.5, [
      shape("palm", { x: 0, y: 0, z: 0.05 }),
      shape("thumb", { x: 0.02, y: 0, z: 0 }),
    ]);
    const { segment: welded, riders } = weld(arm, [hand]);

    assert.deepEqual(riders, [-1, AutoMovieEngineBoneIndex.leftHand, AutoMovieEngineBoneIndex.leftHand]);
    assert.deepEqual(
      welded.shapes.map(({ id }) => id),
      ["forearm", "leftHand.palm", "leftHand.thumb"],
    );
    near(welded.shapes[1]!.transform.position, { x: 0, y: 0, z: 0.3 }, "palm");
    near(welded.shapes[2]!.transform.position, { x: 0.02, y: 0, z: 0.25 }, "thumb");
    // The rider turns with its carrier, so its colliders keep their rotation.
    const { x, y, z, w } = welded.shapes[1]!.transform.rotation;
    assert.ok(Math.hypot(x, y, z) < 1e-12 && Math.abs(Math.abs(w) - 1) < 1e-12, "collider rotation");

    const whole = AutoMovieEnginePhysics.combineMassProperties([
      { mass: 2, centerOfMass: { x: 0, y: 0, z: 0 }, inertia: arm.inertia, inertiaRotation: IDENTITY },
      { mass: 0.5, centerOfMass: { x: 0, y: 0, z: 0.25 }, inertia: hand.inertia, inertiaRotation: IDENTITY },
    ]);
    assert.equal(welded.mass, 2.5);
    near(welded.centerOfMass, { x: 0, y: 0, z: 0.05 }, "centre of mass");
    near(welded.centerOfMass, whole.centerOfMass, "combined centre of mass");
    near(welded.inertia, whole.inertia, "combined inertia");
    assert.equal(welded.bone, "leftLowerArm");
    assert.deepEqual(welded.neutral, arm.neutral);
  });
});
