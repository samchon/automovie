import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { strict as assert } from "node:assert";

import { HUMAN_BODY_FIT_PRICE } from "../../../../../packages/motions/src/internal/body-fit/HUMAN_BODY_FIT_PRICE";
import type { IHumanBodyFitMeritProps } from "../../../../../packages/motions/src/internal/body-fit/IHumanBodyFitMeritProps";
import type { IHumanFitBalanceReading } from "../../../../../packages/motions/src/internal/body-fit/balance/IHumanFitBalanceReading";
import type { IHumanFitBalanceRider } from "../../../../../packages/motions/src/internal/body-fit/balance/IHumanFitBalanceRider";
import { humanFitGoalsBounds } from "../../../../../packages/motions/src/internal/body-fit/goals/humanFitGoalsBounds";
import { humanFitGoalsDirections } from "../../../../../packages/motions/src/internal/body-fit/goals/humanFitGoalsDirections";
import { prepareHumanBodyFitFit } from "../../../../../packages/motions/src/internal/body-fit/prepareHumanBodyFitFit";
import { prepareHumanBodyFitMerit } from "../../../../../packages/motions/src/internal/body-fit/prepareHumanBodyFitMerit";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Hold the measured meanings of whole-body angle, centre and balance options.
 *
 * Scenarios:
 *
 * 1. A 60-degree exact goal and a 30–90 range produce expected radians; a reversed
 *    range is refused.
 * 2. The default world axes stay ordered; an explicit scaled direction has unit
 *    length and follows the requested cardinal axis. Zero is refused.
 * 3. No balance leaves the read absent. The feet mode uses the feet's base; named
 *    support uses only the left foot's bearing part. The raw named form gives
 *    the same result as the tagged form at the fit boundary.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each goal form, its refusal and the untagged balance it must match.
 * @evidence contracts/development/testing.md#behavioral-verification The checks call the goal bounds, the centre directions, the merit reader and the body fit on a stored body.
 * @evidence contracts/development/testing.md#independent-expectations The radians are π/3, π/6 and π/2, the scaled direction is (3, 4, 0) over 5, and the tagged fit is compared with the untagged one.
 */
export async function test_motions_posture_fit_goal_variants(): Promise<void> {
  const angle: IAutoMovieMotionHumanFitGoals.IAngle = {
    points: [
      [{ bone: "leftUpperLeg" }],
      [{ bone: "leftLowerLeg" }],
      [{ bone: "leftFoot" }],
    ],
    degrees: { type: "exact", value: 60 },
  };
  const exact: readonly [number, number] = humanFitGoalsBounds(angle);
  const range: readonly [number, number] = humanFitGoalsBounds({
    ...angle,
    degrees: { type: "range", minimum: 30, maximum: 90 },
  });
  TestValidator.predicate(
    "exact and ranged degrees use the original radian bounds",
    nclose(exact[0], Math.PI / 3, 1e-12) &&
      nclose(exact[1], Math.PI / 3, 1e-12) &&
      nclose(range[0], Math.PI / 6, 1e-12) &&
      nclose(range[1], Math.PI / 2, 1e-12),
  );
  assert.throws((): readonly [number, number] =>
    humanFitGoalsBounds({
      ...angle,
      degrees: { type: "range", minimum: 90, maximum: 30 },
    }),
  );

  const point: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const ordinary: IAutoMovieVector3[] = humanFitGoalsDirections({ point });
  const directed: IAutoMovieVector3[] = humanFitGoalsDirections({
    point,
    axes: [
      { type: "axis", axis: "z" },
      { type: "direction", direction: { x: 3, y: 4, z: 0 } },
    ],
  });
  TestValidator.predicate(
    "centre axes retain default and explicit order and use unit vectors",
    ordinary.length === 3 &&
      vclose(ordinary[0]!, { x: 1, y: 0, z: 0 }, 0) &&
      vclose(ordinary[1]!, { x: 0, y: 1, z: 0 }, 0) &&
      vclose(ordinary[2]!, { x: 0, y: 0, z: 1 }, 0) &&
      directed.length === 2 &&
      vclose(directed[0]!, { x: 0, y: 0, z: 1 }, 0) &&
      vclose(directed[1]!, { x: 0.6, y: 0.8, z: 0 }, 1e-12),
  );
  assert.throws((): IAutoMovieVector3[] =>
    humanFitGoalsDirections({
      point,
      axes: [{ type: "direction", direction: { x: 0, y: 0, z: 0 } }],
    }),
  );

  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { leftUpperArm: [0, 25, 0], rightUpperArm: [0, 25, 0] },
    limbs: {},
  };
  const left: RegExp = /^left(Foot|Toes)$/;
  const right: RegExp = /^right(Foot|Toes)$/;
  const key: Float64Array = new Float64Array();
  const input: IHumanBodyFitMeritProps = {
    body,
    posture,
    variables: [],
    targets: [],
    angles: [],
    bearing: [left, right],
    pairs: [],
    key,
    price: HUMAN_BODY_FIT_PRICE,
  };
  const none: IHumanFitBalanceReading | undefined =
    prepareHumanBodyFitMerit(input).evaluate(key).r.balance;
  const feet: IHumanFitBalanceReading | undefined = prepareHumanBodyFitMerit({
    ...input,
    balance: { type: "feet" },
  }).evaluate(key).r.balance;
  const named: IHumanFitBalanceReading | undefined = prepareHumanBodyFitMerit({
    ...input,
    balance: { type: "parts", parts: [left] },
  }).evaluate(key).r.balance;
  TestValidator.predicate(
    "balance selects just the requested supports",
    none === undefined &&
      feet !== undefined &&
      feet.riders === undefined &&
      named?.riders !== undefined &&
      named.riders.length > 0 &&
      named.riders.every(
        (rider: IHumanFitBalanceRider): boolean =>
          rider.bone === "leftFoot" || rider.bone === "leftToes",
      ),
  );
  const fitting: IAutoMovieMotionHumanBodyFitTypes.IProps = {
    body,
    posture,
    variables: [{ kind: "angle", bone: "leftUpperArm", axis: 0 }],
    bearing: [left, right],
    self: false,
  };
  const fit = prepareHumanBodyFitFit({
    body,
    variables: fitting.variables,
    self: fitting.self,
  });
  const legacy: IAutoMovieMotionHumanBodyFitTypes.IResult = fit({
    posture,
    bearing: fitting.bearing,
    balance: { parts: [left] },
  });
  const tagged: IAutoMovieMotionHumanBodyFitTypes.IResult = fit({
    posture,
    bearing: fitting.bearing,
    balance: { type: "parts", parts: [left] },
  });
  TestValidator.predicate(
    "the fit normalizes the legacy named support to the same physical result",
    nclose(legacy.balance, tagged.balance, 0) &&
      legacy.feasible === tagged.feasible &&
      legacy.reason === tagged.reason,
  );
}
