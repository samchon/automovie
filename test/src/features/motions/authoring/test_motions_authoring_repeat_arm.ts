import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineSweepRotation,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRepeat } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanRepeat";
import { motionHumanStroke } from "../../../../../packages/motions/src/compose/internal/motionHumanStroke";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";
import { vclose } from "../../internal/vclose";
import { standPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";

/**
 * How closely the arm's fit puts the palm on a goal it can meet, metres: a
 * hundredth of a millimetre.
 */
const FIT: number = 1e-5;

/**
 * `AutoMovieMotionHumanRepeat.of` strokes an arm on top of the hold beneath
 * it, as one reach-stage modifier, without claiming the arm.
 *
 * The base holds the standing body's right palm raised before the chest; the
 * stroke runs three cycles from 0.6 s to 2.2 s of 2.6 s.
 *
 * Scenarios:
 *
 * 1. A between stroke from the held place A to B 0.15 m to its right puts
 *    the palm on A blended toward B by the stroke's swing at every second of
 *    the window, to the fit's hundredth of a millimetre, and leaves the hold
 *    as it was before and after the window.
 * 2. Its events `w1` to `w3` sit at the turns as shares of 2.6 s, and its
 *    part claims no channel and reports two draws per cycle.
 * 3. A twist of 30 degrees about the palm's normal keeps the palm where the
 *    hold puts it and turns the hand about that normal by the swing.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the stroke over a hold, its events and claims, and the twist.
 * @evidence contracts/development/testing.md#behavioral-verification Composes acts of a held base and the repeat, and reads the posed palm.
 * @evidence contracts/development/testing.md#independent-expectations The palm's places are the held points blended by the generator's swing; the twist's turn is the swing times 30 degrees about the held normal.
 */
export async function test_motions_authoring_repeat_arm(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = standPosture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const context: IAutoMovieMotionHumanActionContext<object> = motionActionContext(
    body,
    {},
    { subject: "a", posture: rest },
  );
  const bones = (
    posture: IAutoMovieMotionHumanPosture,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
    poseBones(body, resolveHumanPosture(body, posture).pose);
  const palm = (posture: IAutoMovieMotionHumanPosture) =>
    HumanHand.frame(body, bones(posture), "right", "palm");
  const resting = bones(rest);
  const loose: IAutoMovieMotionHumanPosture = {
    ...rest,
    limbs: {
      ...rest.limbs,
      rightArm: {
        point: AutoMovieEngineVector3.add(
          resting.get("rightHand")!.worldPosition,
          { x: 0.05, y: 0.3, z: 0.25 },
        ),
        bend: AutoMovieEngineVector3.add(
          resting.get("rightLowerArm")!.worldPosition,
          { x: -0.1, y: 0, z: 0 },
        ),
      },
    },
  };
  // The hold's turn is the one the fit gives the raised hand, so it is met.
  const held: IAutoMovieMotionHumanPosture = {
    ...loose,
    limbs: {
      ...loose.limbs,
      rightArm: {
        ...loose.limbs.rightArm!,
        rotation: bones(loose).get("rightHand")!.worldRotation,
      },
    },
  };
  const A = palm(held);
  const B: IAutoMovieVector3 = AutoMovieEngineVector3.add(A.point, {
    x: -0.15,
    y: 0,
    z: 0,
  });
  // The held palm's own frame (+Y its normal, +Z its forward), so the goal's
  // turn is the one the hold already meets.
  const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(A.normal);
  const z: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      A.forward,
      AutoMovieEngineVector3.scale(y, AutoMovieEngineVector3.dot(A.forward, y)),
    ),
  );
  const x: IAutoMovieVector3 = AutoMovieEngineVector3.cross(y, z);
  const basis: number[] = [0, 0, 0, 1];
  AutoMovieEngineSweepRotation.fromBasis(
    [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z],
    0,
    3,
    6,
    basis,
    0,
  );
  const facing = { x: basis[0]!, y: basis[1]!, z: basis[2]!, w: basis[3]! };
  const world = (position: IAutoMovieVector3): IAutoMovieMotionFrameTarget => ({
    type: "world",
    transform: { position, rotation: facing },
  });
  const phases: IAutoMovieMotionHumanPhases<
    "reach" | "wave" | "rest" | "start" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "reach", length: 0.6, fixed: true },
      { name: "wave", length: 1.6, fixed: true },
      { name: "rest", length: 0.4, fixed: true },
    ],
  });
  const act = (
    base: IAutoMovieMotionHumanPosture,
    part: IAutoMovieMotionHumanAuthoring.IPart,
  ): IAutoMovieMotionHumanActionPlan =>
    AutoMovieMotionHumanAuthoring.act(context, {
      phases,
      base: { ...syntheticHumanPlan({ duration: 2.6 }), posture: () => base },
      parts: [part],
    });
  const clock: motionHumanStroke.IClock = motionHumanStroke.clock(context, {
    count: 3,
    at: 0.6,
    until: 2.2,
  });

  // 1. A between stroke over the hold.
  const between = AutoMovieMotionHumanRepeat.of(context, {
    phases,
    stroke: {
      type: "between",
      from: { effector: { type: "hand", side: "right" }, target: world(A.point) },
      to: { effector: { type: "hand", side: "right" }, target: world(B) },
    },
    count: 3,
    from: "wave",
    to: "rest",
    events: "w",
  });
  const waved: IAutoMovieMotionHumanActionPlan = act(held, between);
  const turns: number[] = clock.amplitudes.map(
    (_: number, n: number) => (clock.bounds[n]! + clock.bounds[n + 1]!) / 2,
  );
  TestValidator.predicate(
    "the palm follows the stroke from the held place",
    [0.6, 0.7, ...turns, 1.3, 1.9, 2.2].every((t: number): boolean =>
      vclose(
        palm(waved.posture(t)).point,
        AutoMovieEngineVector3.lerp(
          A.point,
          B,
          motionHumanStroke.at(clock, t).swing,
        ),
        FIT,
      ),
    ) &&
      [0.3, 2.4].every((t: number): boolean =>
        vclose(palm(waved.posture(t)).point, A.point, FIT),
      ),
  );

  // 2. Events, claims and draws.
  TestValidator.predicate(
    "the events sit at the turns and the part claims nothing",
    between.events.length === 3 &&
      between.events.every(
        (e, n: number) =>
          e.name === `w${n + 1}` && Math.abs(e.share - turns[n]! / 2.6) < 1e-12,
      ) &&
      between.primitives.length === 0 &&
      between.claims.length === 0 &&
      (between.variations ?? []).length === 6,
  );

  // 3. A twist about the palm's normal.
  const twisted: IAutoMovieMotionHumanActionPlan = act(
    held,
    AutoMovieMotionHumanRepeat.of(context, {
      phases,
      stroke: { type: "twist", effector: { type: "hand", side: "right" }, angle: 30 },
      count: 3,
      from: "wave",
      to: "rest",
    }),
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(A.normal);
  TestValidator.predicate(
    "a twist keeps the palm and turns the hand about its normal",
    turns.every((t: number): boolean => {
      const posed = bones(twisted.posture(t));
      const turn = AutoMovieEngineQuaternion.fromAxisAngle(
        normal,
        30 * motionHumanStroke.at(clock, t).swing,
      );
      const want = AutoMovieEngineQuaternion.multiply(
        turn,
        bones(held).get("rightHand")!.worldRotation,
      );
      const got = posed.get("rightHand")!.worldRotation;
      return (
        vclose(HumanHand.frame(body, posed, "right", "palm").point, A.point, FIT) &&
        Math.abs(
          got.x * want.x + got.y * want.y + got.z * want.z + got.w * want.w,
        ) >
          1 - 1e-9
      );
    }),
  );
}
