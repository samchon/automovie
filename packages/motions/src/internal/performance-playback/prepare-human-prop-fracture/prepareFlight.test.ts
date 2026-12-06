import type {
  IAutoMovieMotionHumanObject,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineGravity } from "@automovie/engine";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareFlight } from "./prepareFlight";

const g: number = AutoMovieEngineGravity.STANDARD;

/** A fragment whose one box collider sits `bottom` metres below the frame. */
function fragment(bottom: number): IAutoMovieMotionHumanObject.IModel {
  const box: IAutoMoviePhysicalShape = {
    id: "shard",
    material: "wood",
    kind: "box",
    halfExtents: { x: 0.1, y: 0.05, z: 0.1 },
    transform: {
      position: { x: 0, y: 0.05 - bottom, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  return { shapes: () => [box] } as IAutoMovieMotionHumanObject.IModel;
}

function frameAt(
  position: IAutoMovieVector3,
  yaw: number = 0,
): IAutoMovieRigidTransform {
  return {
    position,
    rotation: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) },
  };
}

function near(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)),
    `${label}: ${actual} vs ${expected}`,
  );
}

describe("prepareFlight", () => {
  test("drops a released fragment to rest with its lowest collider on the floor", () => {
    // The collider's bottom is 0.2 m below the frame at 1.2 m: 1 m above floor.
    const frame: IAutoMovieRigidTransform = frameAt({ x: 0.5, y: 1.2, z: -1 });
    const flight = prepareFlight(fragment(0.2), frame, { x: 0, y: 0, z: 0 });
    const stop: number = Math.sqrt(2 / g);
    const half: number = flight(stop / 2).position.y;
    near(half, 1.2 - (g * (stop / 2) ** 2) / 2, "free fall at half time");
    for (const t of [stop, stop + 0.5, 10]) {
      const rest = flight(t);
      near(rest.position.y, 0.2, `rest height at ${t} s`);
      near(rest.position.x, 0.5, `rest x at ${t} s`);
      near(rest.position.z, -1, `rest z at ${t} s`);
    }
  });

  test("rises before falling and lands where the closed-form root puts it", () => {
    const frame: IAutoMovieRigidTransform = frameAt({ x: 0, y: 0.5, z: 0 });
    const flight = prepareFlight(fragment(0.1), frame, { x: 2, y: 3, z: 0 });
    const height: number = 0.4;
    const stop: number = 3 / g + Math.sqrt(9 + 2 * g * height) / g;
    near(flight(3 / g).position.y, 0.5 + 9 / (2 * g), "apex");
    near(flight(stop).position.x, 2 * stop, "range at landing");
    near(flight(stop).position.y, 0.1, "landing height");
    assert.deepEqual(flight(stop + 1).position, flight(stop).position);
  });

  test("keeps the descending root exact for a fragment thrown down", () => {
    const frame: IAutoMovieRigidTransform = frameAt({ x: 0, y: 0.3, z: 0 });
    const flight = prepareFlight(fragment(0), frame, { x: 0, y: -4, z: 0 });
    const stop: number = (-4 + Math.sqrt(16 + 2 * g * 0.3)) / g;
    near(flight(stop * 0.999).position.y, 0.3 - 4 * stop * 0.999 - (g * (stop * 0.999) ** 2) / 2, "just before impact");
    near(flight(stop).position.y, 0, "impact");
  });

  test("turns the local launch velocity by the fragment's rotation and keeps the rotation", () => {
    const frame: IAutoMovieRigidTransform = frameAt({ x: 0, y: 1, z: 0 }, Math.PI / 2);
    const flight = prepareFlight(fragment(0), frame, { x: 0, y: 0, z: 1 });
    const at = flight(0.1);
    near(at.position.x, 0.1, "x after 0.1 s");
    near(at.position.z, 0, "z after 0.1 s");
    assert.deepEqual(at.rotation, frame.rotation);
    assert.notEqual(at.rotation, frame.rotation);
  });

  test("refuses a fragment without colliders or with one below the floor", () => {
    const frame: IAutoMovieRigidTransform = frameAt({ x: 0, y: 0.1, z: 0 });
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    assert.throws(
      () => prepareFlight({ shapes: () => [] } as IAutoMovieMotionHumanObject.IModel, frame, zero),
      RangeError,
    );
    assert.throws(() => prepareFlight({} as IAutoMovieMotionHumanObject.IModel, frame, zero), RangeError);
    assert.throws(() => prepareFlight(fragment(0.2), frame, zero), RangeError);
  });
});
