import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readMountFootTurn } from "./readMountFootTurn";

const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

function socket(x: number, y: number, z: number): IAutoMovieHumanoidSurfaces.IFrame {
  return { bone: "leftFoot", point: { x, y, z }, normal: DOWN };
}

describe("readMountFootTurn", () => {
  test("turns a toed-out foot's heel-to-ball line onto +Z", () => {
    // Ball 0.03 m out and 0.18 m ahead of the heel: toed out atan(0.03/0.18).
    const heel = socket(0.01, -0.07, -0.05);
    const ball = socket(0.04, -0.07, 0.13);
    const turn: IAutoMovieQuaternion | undefined = readMountFootTurn(heel, ball);
    assert.ok(turn !== undefined);
    const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(turn, {
      x: 0.03,
      y: 0,
      z: 0.18,
    });
    assert.ok(Math.abs(along.x) <= 1e-12, `x ${along.x}`);
    assert.ok(Math.abs(along.z - Math.hypot(0.03, 0.18)) <= 1e-12, `z ${along.z}`);
    // The turn is about +Y alone, by the toe-out angle inwards.
    const yaw: number = 2 * Math.atan2(turn.y, turn.w);
    assert.ok(Math.abs(yaw + Math.atan2(0.03, 0.18)) <= 1e-12, `yaw ${yaw}`);
    assert.equal(Math.abs(turn.x), 0);
    assert.equal(Math.abs(turn.z), 0);
  });

  test("turns the other way for a foot toed out to -X", () => {
    const turn = readMountFootTurn(socket(-0.01, 0, 0), socket(-0.05, 0, 0.2));
    assert.ok(turn !== undefined);
    assert.ok(Math.abs(2 * Math.atan2(turn.y, turn.w) - Math.atan2(0.04, 0.2)) <= 1e-12);
  });

  test("reads only the line in plan, whatever the heights of its ends", () => {
    const flat = readMountFootTurn(socket(0, 0, 0), socket(0.02, 0, 0.16));
    const raised = readMountFootTurn(socket(0, -0.03, 0), socket(0.02, 0.04, 0.16));
    assert.deepEqual(raised, flat);
  });

  test("leaves a foot whose bone already runs along it unturned", () => {
    assert.equal(readMountFootTurn(socket(0.02, -0.07, -0.05), socket(0.02, -0.07, 0.14)), undefined);
  });
});
