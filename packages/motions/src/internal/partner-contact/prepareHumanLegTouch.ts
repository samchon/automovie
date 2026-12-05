import { prepareHumanTouchClockPhrase } from "../touch-contact/prepareHumanTouchClockPhrase";
import {
  AutoMovieEngineVector3,
  AutoMovieEngineQuaternion,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLegTouch,
  IAutoMovieMotionHumanActionPlan,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieVector3,
  IAutoMovieHumanLimbGoal,
  AutoMovieHumanoidBone,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEvaluation,
} from "@automovie/interface";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { HUMAN_BALANCE_TOLERANCE } from "../balance-authoring/HUMAN_BALANCE_TOLERANCE";
import { HUMAN_TARGET_DEFAULTS } from "../reference-frames/HUMAN_TARGET_DEFAULTS";
import { humanBaseUnder } from "./humanBaseUnder";
import { humanTimingTransport } from "./humanTimingTransport";
import { prepareHumanPostureCorrection } from "../walking-terrain/posture-correction/prepareHumanPostureCorrection";
import { prepareResolveHumanTarget } from "../reference-frames/prepareResolveHumanTarget";
import { prepareSupportCorrection } from "../body-kinematics/prepareSupportCorrection";
import { prepareGroundedBalance } from "../balance-reading/prepareGroundedBalance";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { HUMAN_LEG_TOUCH_KNEE } from "./HUMAN_LEG_TOUCH_KNEE";
import { HUMAN_LEG_TOUCH_SHIFT } from "./HUMAN_LEG_TOUCH_SHIFT";
import { HUMAN_LEG_TOUCH_TOLERANCE } from "./HUMAN_LEG_TOUCH_TOLERANCE";
import { HUMAN_LEG_TOUCH_HEEL } from "./HUMAN_LEG_TOUCH_HEEL";
import { prepare as humanPhysicsPrepare } from "../law/human-physics/prepare";
import { declared as humanPhysicsDeclared } from "../law/human-physics/declared";

/**
 * Plan a touch with the leg.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the hold is negative, the centre of mass does
 * not settle over the standing ankle, or the knee cannot be put on the
 * place by shifting the root within `SHIFT` to the solver's place
 * tolerance.
 *
 * A touch with the leg while standing (effectors below the hip): the toes, the
 * heel or the knee of one leg is brought onto a place and held there, the other
 * leg bearing the body.
 *
 * The body first moves over its standing foot: the root is shifted level until
 * the pelvis stands over that ankle, or, with balance asked
 * (`IAutoMovieMotionHumanBalance`), until the centre of mass does
 * (`prepareHumanBalanceCentreOf`), the standing leg keeping its planted goal.
 * The moving leg is then a goal of the posture resolver, as an arm is: for the
 * toes and the heel the ankle is placed so that part of the foot, read in the
 * foot's rest frame and turned as the foot stood at the entry, lies on the
 * place; for the knee the thigh's length fixes where the hip must be, so the
 * root is shifted further along the level line to the place until the knee, the
 * leg's bend hint, is exactly a thigh from the displayed hip, and the shank
 * hangs from it with the foot left free, since a foot held as it stood would
 * state another plane for the knee. A place the leg does not reach so is
 * refused.
 *
 * Events: `ready` on the place, `strokeEnd` and `relax` at the hold's end, as a
 * touch's. The leg may be cut from `relax` on.
 *
 * First pass: the foot's parts are offsets of the ankle (provisional where
 * marked), the shin is the round kick's and has no slow stroke here, the
 * contact is not declared as a window, and the standing balance is the static
 * one, not checked through the lift.
 */
export function prepareHumanLegTouch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLegTouch.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanLegTouch.IParams = context.params;
  const body = context.body;
  const part: IAutoMovieMotionHumanLegTouch.With = p.with ?? "toes";
  const side: AutoMovieHumanSide = p.side ?? "right";
  const standing: AutoMovieHumanSide = side === "right" ? "left" : "right";
  const hold: number = p.hold ?? 0.5;
  AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const foot = context.entry.feet[side];
  const place: IAutoMovieMotionHumanTarget.IPlace =
    prepareResolveHumanTarget(
      context,
      p.target,
      HUMAN_TARGET_DEFAULTS.ahead,
    )(context.offset, entry);
  function level(v: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      x: v.x,
      y: 0,
      z: v.z,
    };
  }

  // The root over the standing ankle, with the moving leg's goal `at`.
  const moved: (
    posture: IAutoMovieMotionHumanPosture,
    shift: IAutoMovieVector3,
    goal?: IAutoMovieHumanLimbGoal,
  ) => IAutoMovieMotionHumanPosture = prepareMoved(side);
  const ankle: IAutoMovieVector3 = context.entry.feet[standing].ankle;

  // The entry geometry places the pelvis over the stance ankle. Active corrections use the resulting foot support.
  const over: IAutoMovieVector3 = level(
    AutoMovieEngineVector3.subtract(
      ankle,
      AutoMovieEngineVector3.add(
        entry.root,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading(entry),
          body.rest[AutoMovieEngineBoneIndex.hips]!,
        ),
      ),
    ),
  );
  // The moving leg's rest joints, which its goal on the place reads.
  const upperLeg: IAutoMovieVector3 =
    body.rest[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperLeg
        : AutoMovieEngineBoneIndex.rightUpperLeg
    ]!;
  const lowerLeg: IAutoMovieVector3 =
    body.rest[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftLowerLeg
        : AutoMovieEngineBoneIndex.rightLowerLeg
    ]!;
  const restFoot: IAutoMovieVector3 =
    body.rest[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftFoot
        : AutoMovieEngineBoneIndex.rightFoot
    ]!;
  const restToes: IAutoMovieVector3 =
    body.rest[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftToes
        : AutoMovieEngineBoneIndex.rightToes
    ]!;

  // The leg's two lengths are this body's own, between its rest joints: the
  // knee falls on its place only on the circle those lengths allow.
  const thigh: number = AutoMovieEngineVector3.distance(lowerLeg, upperLeg);
  const shank: number = AutoMovieEngineVector3.distance(restFoot, lowerLeg);
  function turned(local: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(foot.rotation, local);
  }
  // The hip as the body displays it under a shift: the pelvis is fitted
  // over the planted leg, so the hip is read, not carried with the root.
  const requested: readonly AutoMovieHumanoidBone[] =
    [`${side}UpperLeg`];
  const frames: IHumanPoseBones = preparePoseBones(body, requested);
  const hipIndex: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftUpperLeg
      : AutoMovieEngineBoneIndex.rightUpperLeg;
  const resolve = prepareResolveHumanPosture(body);
  function hip(by: IAutoMovieVector3): IAutoMovieVector3 {
    return frames(resolve(moved(entry, by)).pose)[hipIndex]!
      .worldPosition;
  }
  let shift: IAutoMovieVector3 = over;
  let goal: IAutoMovieHumanLimbGoal;
  if (part === "knee") {
    const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      place.point,
      AutoMovieEngineVector3.scale(place.normal, HUMAN_LEG_TOUCH_KNEE),
    );
    // The shift that puts the displayed hip a thigh from the knee: the
    // nearer root of the thigh's length along the level line to the knee,
    // taken again from the hip each shift displays, until the hip is a
    // thigh from the knee within the solver's place tolerance; a pass that
    // does not shrink the residual cannot converge and stops the search.
    const initial: IAutoMovieVector3 = hip(shift);
    let current: IAutoMovieVector3 = initial;
    let residual: number = Infinity;
    for (;;) {
      const before: number = residual;
      const from: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        knee,
        current,
      );
      const flat: IAutoMovieVector3 = level(from);
      const line: IAutoMovieVector3 =
        AutoMovieEngineVector3.length(flat) > 1e-6
          ? AutoMovieEngineVector3.normalize(flat)
          : { x: 0, y: 0, z: 1 };
      const along: number = AutoMovieEngineVector3.dot(from, line);
      const inside: number =
        along ** 2 - (AutoMovieEngineVector3.dot(from, from) - thigh ** 2);
      // No level shift puts the hip a thigh from the knee.
      if (inside < 0) {
        residual = Math.abs(
          AutoMovieEngineVector3.distance(knee, current) - thigh,
        );
        break;
      }
      const root: number = Math.sqrt(inside);
      const far: number = [along - root, along + root].sort(
        (a: number, b: number): number => Math.abs(a) - Math.abs(b),
      )[0]!;
      shift = AutoMovieEngineVector3.add(
        shift,
        AutoMovieEngineVector3.scale(line, far),
      );
      current = hip(shift);
      residual = Math.abs(
        AutoMovieEngineVector3.distance(knee, current) - thigh,
      );
      if (AutoMovieEngineVector3.distance(shift, over) > HUMAN_LEG_TOUCH_SHIFT) break;
      if (residual <= HUMAN_LEG_TOUCH_TOLERANCE || residual >= before) break;
    }
    if (
      AutoMovieEngineVector3.distance(shift, over) > HUMAN_LEG_TOUCH_SHIFT ||
      residual > HUMAN_LEG_TOUCH_TOLERANCE
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "target",
        value: `${(AutoMovieEngineVector3.distance(knee, initial) * 1000).toFixed(0)} mm`,
        feasible: { kind: "alternatives", values: ["a nearer place"] },
        reason: `The knee is a thigh of ${(thigh * 1000).toFixed(0)} mm from the hip, and the place lies ${(AutoMovieEngineVector3.distance(knee, initial) * 1000).toFixed(0)} mm from it, which a shift of the body within ${(HUMAN_LEG_TOUCH_SHIFT * 1000).toFixed(0)} mm does not close (the hip stays ${(residual * 1000).toFixed(0)} mm off the thigh's length)`,
        fix: "stand nearer the place, or aim the knee at a place at the hip's height or below",
      });
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      level(AutoMovieEngineVector3.subtract(knee, current)),
    );
    const down: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        { x: 0, y: -1, z: 0 },
        AutoMovieEngineVector3.scale(line, 0.5),
      ),
    );
    // No rotation is asked of the foot: a foot turned as it stood would
    // state the knee's plane against the bend point.
    goal = {
      point: AutoMovieEngineVector3.add(
        knee,
        AutoMovieEngineVector3.scale(down, shank),
      ),
      bend: knee,
    };
  } else {
    const local: IAutoMovieVector3 =
      part === "toes"
        ? AutoMovieEngineVector3.subtract(restToes, restFoot)
        : { x: 0, y: -restFoot.y, z: -HUMAN_LEG_TOUCH_HEEL };
    goal = {
      point: AutoMovieEngineVector3.subtract(place.point, turned(local)),
      rotation: foot.rotation,
      // The knee ahead of the hip, as the foot stood at the entry.
      bend: AutoMovieEngineVector3.add(
        hip(shift),
        turned({ x: 0, y: 0, z: thigh }),
      ),
    };
  }

  // The clock: out, the hold, back.
  const clock: IAutoMovieMotionClock = prepareHumanTouchClockPhrase(context, {
    reach:
      1.5 *
      humanTimingTransport(
        AutoMovieEngineVector3.distance(goal.point, foot.ankle),
      ),
    hold,
    fixed: true,
  });
  const reach: number = clock.time("ready");
  const relax: number = clock.time("relax");
  const duration: number = clock.end;
  const base: IAutoMovieMotionHumanActionPlan =
    humanBaseUnder(context, duration);
  const lift: number = 0.05;
  const events: IAutoMovieMotionHumanActionPlan["events"] = [
    { name: "ready", time: reach },
    { name: "strokeStart", time: reach },
    { name: "strokeEnd", time: relax },
    { name: "relax", time: relax },
  ];
  const window: IAutoMovieMotionHumanBalance.Window = humanPhysicsPrepare(
    p,
    {},
    context.offset,
    { end: duration, events },
    context.time,
  );
  const contacts: IAutoMovieMotionHumanContactWindow[] = base.contacts.filter(
    (c: IAutoMovieMotionHumanContactWindow): boolean =>
      c.part !== `${side}Foot`,
  );
  const adjust: ReturnType<typeof prepareGroundedBalance> =
    window?.by === "hips" && part === "knee"
      ? prepareSupportCorrection(body, window, { end: duration, contacts }, [
          `${side}LowerLeg`,
        ])
      : prepareGroundedBalance(body, window, () => [standing]);

  // The leg's posture before the correction at a second.
  const share: (t: number) => number = clock.envelope(
    ["start", "ready"],
    ["relax", "end"],
  );
  const travel: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goal.point,
    foot.ankle,
  );
  function rawAt(
    t: number,
    nativeProjection?: IAutoMovieMotionHumanPosture.Projection,
    evaluation?: IAutoMovieMotionHumanEvaluation,
  ): IAutoMovieMotionHumanPosture {
    const s: number = share(t);
    return moved(
      base.posture(t, nativeProjection, evaluation),
      AutoMovieEngineVector3.scale(shift, s),
      {
        point: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            foot.ankle,
            AutoMovieEngineVector3.scale(travel, s),
          ),
          { x: 0, y: lift * Math.sin(Math.PI * s), z: 0 },
        ),
        ...(goal.rotation === undefined ? {} : { rotation: goal.rotation }),
        // The hint rides the root, which is short of its full shift by 1 - s.
        bend: AutoMovieEngineVector3.subtract(
          goal.bend,
          AutoMovieEngineVector3.scale(shift, 1 - s),
        ),
        ...(s === 0 ? { planted: true } : {}),
      },
    );
  }

  // The correction is solved at its knots, the reach's and the relax's
  // ends among them, and read from their trajectory
  // (`prepareHumanPostureCorrection`).
  const corrected: (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ) => IAutoMovieMotionHumanPosture =
    window === null
      ? (
          posture: IAutoMovieMotionHumanPosture,
        ): IAutoMovieMotionHumanPosture => posture
      : prepareHumanPostureCorrection(
          (t: number): IAutoMovieMotionHumanPosture => rawAt(t),
          window,
          [reach, relax],
          adjust,
          {
            root: HUMAN_BALANCE_TOLERANCE,
            angle: AutoMovieEngineRomTolerance,
            step: HUMAN_ARM_TRAJECTORY_STEP,
          },
        );
  return {
    end: duration,
    events,
    ...humanPhysicsDeclared(context.params, window),
    contacts,
    posture: (
      t: number,
      nativeProjection?: IAutoMovieMotionHumanPosture.Projection,
      evaluation?: IAutoMovieMotionHumanEvaluation,
    ): IAutoMovieMotionHumanPosture => {
      const held: number = Math.min(duration, Math.max(0, t));
      return corrected(rawAt(held, nativeProjection, evaluation), held);
    },
  };
}

/**
 * Prepare the posture with the root shifted over the standing ankle and the
 * moving leg's goal set.
 * Parameter side: The moving leg's side.
 * Returns: The reader of the posture, by the posture, the shift and the goal.
 */
function prepareMoved(
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  shift: IAutoMovieVector3,
  goal?: IAutoMovieHumanLimbGoal,
) => IAutoMovieMotionHumanPosture {
  return (
    posture: IAutoMovieMotionHumanPosture,
    shift: IAutoMovieVector3,
    goal?: IAutoMovieHumanLimbGoal,
  ): IAutoMovieMotionHumanPosture => ({
    ...posture,
    root: AutoMovieEngineVector3.add(posture.root, shift),
    ...(goal === undefined
      ? {}
      : {
          limbs:
            side === "left"
              ? { ...posture.limbs, leftLeg: goal }
              : { ...posture.limbs, rightLeg: goal },
        }),
  });
}
