import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkPoseTurned } from "./prepareHumanTrunkPoseTurned";

/** The trunk's turning joints, and the head's righting ones. */
const TRUNK: readonly AutoMovieHumanoidBone[] = ["spine", "chest"];
const HEAD: readonly AutoMovieHumanoidBone[] = ["neck", "head"];

type Range = NonNullable<ReturnType<typeof AutoMovieEngineKinematics.getConstraint>>;
type Limit = { min: number; max: number };

describe("prepareHumanTrunkPoseTurned", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const range = (bone: AutoMovieHumanoidBone): Range =>
    AutoMovieEngineKinematics.getConstraint(
      bone,
      body.skeleton.bones.find((b: IAutoMovieBone): boolean => b.bone === bone)?.constraint ?? null,
    )!;
  // Upright, the chest flexed 2, bent 5 and twisted 3 degrees.
  const upright: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0.9, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { chest: [2, 5, 3], leftUpperArm: [10, 0, 0] },
    limbs: {},
  };
  /**
   * The documented law in closed form: each trunk joint moves `share` of the
   * way from its angle to its range's end (abduction's minimum and twist's
   * maximum for the left), and the neck and the head each take back half of
   * the total, clamped to their own ranges.
   */
  const expected = (share: number, toLeft: 1 | -1): number[][] => {
    const toward = (v: number, limit: Limit, sign: number): number =>
      v + share * ((sign > 0 ? limit.max : limit.min) - v);
    const clamp = (v: number, limit: Limit): number => Math.min(limit.max, Math.max(limit.min, v));
    let roll: number = 0;
    let twist: number = 0;
    const out: number[][] = TRUNK.map((bone: AutoMovieHumanoidBone): number[] => {
      const was: readonly [number, number, number] = upright.joints[bone] ?? [0, 0, 0];
      const next: number[] = [
        was[0],
        toward(was[1], range(bone).abduction!, -toLeft),
        toward(was[2], range(bone).twist!, toLeft),
      ];
      roll += next[1]! - was[1];
      twist += next[2]! - was[2];
      return next;
    });
    for (const bone of HEAD)
      out.push([0, clamp(-roll / 2, range(bone).abduction!), clamp(-twist / 2, range(bone).twist!)]);
    return out;
  };
  const read = (posture: IAutoMovieMotionHumanPosture): number[][] =>
    [...TRUNK, ...HEAD].map((bone: AutoMovieHumanoidBone): number[] => [...(posture.joints[bone] ?? [0, 0, 0])]);
  const agree = (a: number[][], b: number[][]): boolean =>
    a.every((row: number[], i: number): boolean =>
      row.every((v: number, j: number): boolean => nclose(v, b[i]![j]!, 1e-9)),
    );
  const turnLeft = prepareHumanTrunkPoseTurned(body, "left");
  const turnRight = prepareHumanTrunkPoseTurned(body, "right");

  test("turns the trunk a share toward the left's range ends and rights the head by half, flexion and limbs kept", () => {
    const left: IAutoMovieMotionHumanPosture = turnLeft(upright, 0.4);
    assert.ok(agree(read(left), expected(0.4, 1)));
    assert.equal(left.joints.leftUpperArm, upright.joints.leftUpperArm);
    assert.equal(left.joints.chest![0], 2);
  });

  test("turns toward the other ends for the right", () => {
    assert.ok(agree(read(turnRight(upright, 0.4)), expected(0.4, -1)));
  });

  test("turns a negative share the other way and keeps the posture at no share", () => {
    assert.ok(agree(read(turnLeft(upright, -0.4)), read(turnRight(upright, 0.4))));
    assert.ok(agree(read(turnLeft(upright, 0)), read(upright)));
  });
});
