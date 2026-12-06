import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import type { IPrepareHumanFreeCurveReader } from "./IPrepareHumanFreeCurveReader";
import { prepareHumanFreeCurve } from "./prepareHumanFreeCurve";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

const NEUTRAL: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

/** The phases read: 25 midpoints of [0, 1]. */
const SHARES: readonly number[] = Array.from(
  { length: 25 },
  (_: unknown, i: number): number => (i + 0.5) / 25,
);

function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

test("fits a tuck's free legs as a pure function of the phase, on the goals as a cold fit", async () => {
  const body: IAutoMovieMotionHumanBody = await BODY;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> = prepareResolveHumanPosture(body);
  const rest: IAutoMovieResolvedBones = body.poseResolution.resolveMap(resolve(NEUTRAL).pose);
  const length: number =
    rest[AutoMovieEngineBoneIndex.leftUpperLeg]!.worldPosition.y -
    rest[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition.y;
  // Both feet free, drawn up toward the hips and out again,
  // y = hip − L (0.9 − 0.35 sin πu), z = hip + 0.2 sin πu, the knees forward.
  function at(share: number): IAutoMovieMotionHumanPosture {
    const tuck: number = Math.sin(Math.PI * share);
    function leg(side: "left" | "right"): IAutoMovieHumanLimbGoal {
      const h: IAutoMovieVector3 = rest[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!.worldPosition;
      return {
        point: { x: h.x, y: h.y - length * (0.9 - 0.35 * tuck), z: h.z + 0.2 * tuck },
        bend: { x: h.x, y: h.y - 0.45 * length, z: h.z + 0.6 },
      };
    }
    return { ...NEUTRAL, limbs: { leftLeg: leg("left"), rightLeg: leg("right") } };
  }
  const curve: IPrepareHumanFreeCurveReader = prepareHumanFreeCurve(body, at, 0.6);
  function read(share: number): IAutoMoviePose {
    return curve(share).pose;
  }

  // Each read continues the one before, yet reads in reverse agree exactly.
  const forward: IAutoMoviePose[] = SHARES.map(read);
  assert.deepStrictEqual([...SHARES].reverse().map(read).reverse(), forward);

  // The fit's acceptance radius: the leg's length times the ROM tolerance in
  // radians. The bend goal leaves one swivel, so a knee lies within a
  // millimetre of a cold fit's.
  const radius: number = (length * AutoMovieEngineRomTolerance * Math.PI) / 180;
  SHARES.forEach((share: number, i: number): void => {
    const shown: IAutoMovieResolvedBones = body.poseResolution.resolveMap(forward[i]!);
    const cold: IAutoMovieResolvedBones = body.poseResolution.resolveMap(resolve(at(share)).pose);
    for (const side of ["left", "right"] as const) {
      assert.ok(
        distance(
          shown[AutoMovieEngineBoneIndex[`${side}Foot`]]!.worldPosition,
          at(share).limbs[`${side}Leg`]!.point,
        ) <= radius,
        `${side} ankle at ${share}`,
      );
      assert.ok(
        distance(
          shown[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!.worldPosition,
          cold[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!.worldPosition,
        ) <= 1e-3,
        `${side} knee at ${share}`,
      );
    }
  });
});
