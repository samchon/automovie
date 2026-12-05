import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import type { IHumanArmTrajectoryContextProblem } from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/IHumanArmTrajectoryContextProblem";
import {
  prepareHumanArmSeedContinuation,
} from "../../../../../packages/motions/src/internal/arm-trajectory/prepareHumanArmSeedContinuation";
import {
  prepareHumanArmTrajectoryContext,
} from "../../../../../packages/motions/src/internal/arm-trajectory/prepareHumanArmTrajectoryContext";
import { preparePlaceHumanArm } from "../../../../../packages/motions/src/internal/arm-placement/preparePlaceHumanArm";
import { prepareResolveHumanArmChain } from "../../../../../packages/motions/src/internal/arm-placement/prepareResolveHumanArmChain";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import type { IContext as IHumanArmTrajectoryModelContext } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/IContext";
import type { ISite as IHumanArmTrajectoryModelSite } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/ISite";

/** Four rounded operations bound the unit-scale linear site displacement. */
const POSITION_ROUNDING: number = 4 * Number.EPSILON;

/**
 * Advance the hand's target from its seeded contact to the authored site and
 * carry each correction to the next continuation step.
 *
 * Scenarios:
 *
 * 1. A 0.25-meter change divides into the measured 50 equal steps. The first
 *    target moves by 0.005 m and the last reaches the requested site. The
 *    corrector's first coordinate increments by one each time.
 * 2. A corrector refusing its second target ends the continuation there.
 * 3. The final correction reads the authored cone. A pose 15 degrees off a
 *    10-degree cone cannot be admitted by shifting the cone towards the seed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines fixed-step contact continuation, reuse of the prior correction and termination on first refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Moves one 0.25 m target via a recording corrector and repeats with a corrector refusing its second call.
 * @evidence contracts/development/testing.md#independent-expectations Fifty increments of 0.005 m reach the site, and each returned coordinate increases by one before reuse. The rejecting fixture stops on its second target.
 */
export async function test_motions_posture_arm_seed_continuation(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  };
  const rest: IAutoMovieMotionHumanArmClearance.IArm = {
    upper: [0, 0, 0],
    lower: [0, 0, 0],
    hand: [0, 0, 0],
  };
  const base: IHumanArmTrajectoryContextProblem["bases"][number] = {
    pose,
    others: [],
  };
  const c: IHumanArmTrajectoryModelContext = prepareHumanArmTrajectoryContext(
    body,
    ["right"],
  )({
    body,
    times: [0, 1, 2],
    bases: [base, base, base],
    arms: [{ side: "right", rest, sites: [] }],
    still: true,
  });
  const wrist: IAutoMovieVector3 = prepareResolveHumanArmChain(c.setups[0]!)(
    c.frames[0]![1]!,
  )(c.rest[0]!).wrist;
  const goal: IHumanArmTrajectoryModelSite = {
    point: { ...wrist, x: wrist.x + 0.25 },
    contact: { x: 0, y: 0, z: 0 },
    disc: 0,
  };
  const context: IHumanArmTrajectoryModelContext = {
    ...c,
    sites: [[undefined, goal, undefined]],
  };
  function at(
    sites: (IHumanArmTrajectoryModelSite | undefined)[],
  ): IHumanArmTrajectoryModelContext {
    return {
      ...context,
      sites: [[undefined, sites[0], undefined]],
    };
  }
  const requested: number[] = [];
  const solved: number[][] | undefined = prepareHumanArmSeedContinuation(
    context,
    at,
    (trial) => (q) => {
      requested.push(trial.sites[0]![1]!.point.x);
      const next: number[] = [...q[0]!];
      next[0] = next[0]! + 1;
      return { x: [next], met: true };
    },
  )(c.rest);
  TestValidator.predicate(
    "all target steps and corrections are carried",
    requested.length === 50 &&
      nclose(requested[0]!, wrist.x + 0.005, POSITION_ROUNDING) &&
      nclose(requested[49]!, goal.point.x, POSITION_ROUNDING) &&
      solved?.[0]?.[0] === c.rest[0]![0]! + 50,
  );

  let count: number = 0;
  const refused: number[][] | undefined = prepareHumanArmSeedContinuation(
    context,
    at,
    () => (q) => ({
      x: q.map((row: readonly number[]): number[] => [...row]),
      met: ++count < 2,
    }),
  )(c.rest);
  TestValidator.equals(
    "stop at the first impossible continuation",
    [count, refused],
    [2, undefined],
  );

  const hand: IAutoMovieQuaternion = preparePlaceHumanArm(c.setups[0]!)(
    c.frames[0]![1]!,
  )(c.rest[0]!).hand;
  const axis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const turn = (degrees: number): IAutoMovieQuaternion =>
    AutoMovieEngineQuaternion.multiply(
      hand,
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(degrees),
    );
  const asked: IHumanArmTrajectoryModelContext = {
    ...context,
    sites: [
      [
        undefined,
        {
          ...goal,
          rotation: turn(30),
          freedom: { type: "cone", axis, from: 0, to: 10 },
        },
        undefined,
      ],
    ],
  };
  let corrections: number = 0;
  const outside: number[][] | undefined = prepareHumanArmSeedContinuation(
    asked,
    at,
    (trial) => (q) => ({
      x: q.map((row: readonly number[]): number[] => [...row]),
      met:
        ++corrections < 50 ||
        AutoMovieEngineVector3.dot(
          AutoMovieEngineQuaternion.rotateVector(turn(15), axis),
          AutoMovieEngineQuaternion.rotateVector(
            trial.sites[0]![1]!.rotation!,
            axis,
          ),
        ) >= Math.cos((10 * Math.PI) / 180),
    }),
  )(c.rest);
  TestValidator.equals(
    "the final authored cone rejects the pose 15 degrees off its axis",
    [corrections, outside],
    [50, undefined],
  );
}
