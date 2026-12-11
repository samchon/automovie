import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSurface,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCarryHumanPosture } from "../body-kinematics/prepareCarryHumanPosture";
import { prepareStandingLegs } from "../foot-support/prepareStandingLegs";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { FORWARD } from "../reference-frames/FORWARD";
import { LEFT } from "../reference-frames/LEFT";
import { UP } from "../reference-frames/UP";
import type { IGlideSlope } from "./IGlideSlope";
import type { ISurfaceGlideClock } from "./ISurfaceGlideClock";
import type { ISurfaceGlideTrajectory } from "./ISurfaceGlideTrajectory";
import { SURFACE_GLIDE_ACQUIRE } from "./SURFACE_GLIDE_ACQUIRE";
import { SURFACE_GLIDE_BRAKE } from "./SURFACE_GLIDE_BRAKE";
import { prepareGlideSlope } from "./prepareGlideSlope";
import type { ILeg } from "./prepareHumanSurfaceGlide-operations/ILeg";
import { prepareSurfaceGlideClock } from "./prepareSurfaceGlideClock";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * Plan a straight glide or an arc on the bearing plane.
 *
 * A descent bears on the named fixed slope. Return bearing windows, speed
 * events and a time-sampled posture reader. Refuse a non-standing entry,
 * missing ground support, an unnamed slope for a grade, an infeasible
 * arc radius or values outside their authored bounds.
 *
 * Both ankles follow the carrier frame as the stance lowers and the trunk
 * leans into the turn. The speed profile, crouch and lean are provisional.
 * Short-track measurements describe phase duration and blade load. Ski turn
 * measurements distinguish load transfer from skidding. The law models the
 * bilateral arc and longitudinal deceleration.
 * https://doi.org/10.1080/14763141.2018.1441898
 * https://doi.org/10.1371/journal.pone.0176975
 */
export function prepareHumanSurfaceGlide(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ISnowGlideParams>,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params }: typeof context = context;
  const motionClock: ISurfaceGlideClock = prepareSurfaceGlideClock(params);
  const { end, speed, braking } = motionClock;
  const turn: number = HumanMotionBound.within(
    "turn",
    params.turn ?? 0,
    -180,
    180,
    "deg",
  );
  const grade: number = HumanMotionBound.within(
    "grade",
    params.grade ?? 0,
    -20,
    20,
    "deg",
  );
  // A descent glides on the slope the scene declares: the skis bear on
  // its surface, and with no slope under them a grade would carry the
  // body below the level ground it stands on.
  const slope: string | undefined = params.slope;
  if (grade !== 0 && slope === undefined)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "slope",
      value: grade,
      feasible: null,
      reason: `a ${grade} degree descent glides on a slope, and no slope is named under the skis`,
      fix: "name the scene's slope the skis glide on, or glide on level snow",
    });
  const bears = (part: "leftFoot" | "rightFoot"): boolean =>
    entry.supports.some(
      (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        support.part === part &&
        (support.support.kind === "ground" ||
          (slope !== undefined &&
            support.support.kind === "prop" &&
            support.support.subject === slope)) &&
        (support.kind === "plant" ||
          support.kind === "pivot" ||
          support.kind === "bear"),
    );
  if (
    entry.base.kind !== "standing" ||
    !bears("leftFoot") ||
    !bears("rightFoot")
  )
    throw createHumanMotionAbort({
      kind: "base",
      axis: "base",
      value: entry.base.kind,
      feasible: { kind: "alternatives", values: ["standing"] },
      reason: "a bilateral glide begins on two surface-bearing feet",
      fix: "enter from standing on two feet or continue a bilateral glide",
    });

  const start: IAutoMovieMotionHumanPosture = entry.posture;
  const yawed: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle(UP);
  const desired: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    yawed(start.yaw),
    AutoMovieEngineQuaternion.prepareAxisAngle(LEFT)(grade),
  );
  const deck: IGlideSlope | undefined =
    slope === undefined
      ? undefined
      : prepareGlideSlope(context, slope, desired);
  const origin: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.prepareLerp(
      entry.feet.left.ankle,
      entry.feet.right.ankle,
    )(0.5),
    rotation: deck?.rotation ?? desired,
  };
  const carry: ReturnType<ReturnType<typeof prepareCarryHumanPosture>> =
    prepareCarryHumanPosture(origin)(start);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    origin.rotation,
  );
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    origin.rotation,
    FORWARD,
  );
  const enteredSpeed: number = Math.max(
    0,
    AutoMovieEngineVector3.dot(entry.velocity.linear, forward),
  );
  const trajectory: ISurfaceGlideTrajectory = motionClock.prepare(enteredSpeed);
  const curvature: number =
    (turn * AutoMovieEngineQuaternion.DEG2RAD) / trajectory.travel;
  const leftOffset: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    "left",
    "sole",
  )();
  const rightOffset: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    "right",
    "sole",
  )();
  // A foot's sole in the glide's frame, on the deck when there is one.
  function foot(
    entered: IAutoMovieMotionHumanEntryState.IFoot,
    offset: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const contact: IAutoMovieVector3 =
      deck === undefined
        ? entered.ankle
        : deck.enter(
            AutoMovieEngineVector3.add(
              entered.ankle,
              AutoMovieEngineQuaternion.rotateVector(entered.rotation, offset),
            ),
          );
    return AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(contact, origin.position),
    );
  }
  const leftLocal: IAutoMovieVector3 = foot(entry.feet.left, leftOffset);
  const rightLocal: IAutoMovieVector3 = foot(entry.feet.right, rightOffset);
  if (
    [leftLocal, rightLocal].some(
      (local: IAutoMovieVector3): boolean => 1 - curvature * local.x <= 0,
    )
  )
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "turn",
      value: turn,
      feasible: null,
      reason: "the glide arc must turn outside both skate or ski paths",
      fix: "use a gentler turn, a longer duration or a higher travel speed",
    });
  if (deck !== undefined) {
    deck.travel(origin.position, leftLocal, trajectory.travel, curvature);
    deck.travel(origin.position, rightLocal, trajectory.travel, curvature);
  }

  function tangent(local: IAutoMovieVector3): IAutoMovieQuaternion {
    return yawed(
      Math.atan2(curvature * local.z, 1 - curvature * local.x) /
        AutoMovieEngineQuaternion.DEG2RAD,
    );
  }
  const leftToe: IAutoMovieQuaternion = tangent(leftLocal);
  const rightToe: IAutoMovieQuaternion = tangent(rightLocal);
  const knees: IAutoMovieMotionHumanPosture["limbs"] = prepareStandingLegs(
    body,
    0,
  )(start.yaw)(start.root, {
    left: entry.feet.left.ankle,
    right: entry.feet.right.ankle,
  });
  const legs: ILeg[] = [
    {
      limb: "leftLeg",
      knee: knees.leftLeg!,
      entered: entry.feet.left.rotation,
      local: leftLocal,
      toe: leftToe,
      offset: leftOffset,
    },
    {
      limb: "rightLeg",
      knee: knees.rightLeg!,
      entered: entry.feet.right.rotation,
      local: rightLocal,
      toe: rightToe,
      offset: rightOffset,
    },
  ];
  const contacts: IAutoMovieMotionHumanContactWindow[] = (
    ["leftFoot", "rightFoot"] as const
  ).map(
    (part: "leftFoot" | "rightFoot"): IAutoMovieMotionHumanContactWindow => ({
      part,
      kind: "bear",
      start: 0,
      end: 1,
      support:
        slope === undefined
          ? { kind: "ground" }
          : {
              kind: "prop",
              subject: slope,
              point: deck!.point,
              carries: false,
            },
    }),
  );
  if (braking > 0 && grade === 0)
    for (const contact of [...contacts])
      contacts.push({ ...contact, kind: "plant", start: 1 });
  const turnLean: number = Math.min(
    7,
    Math.max(-7, speed * speed * curvature * 3),
  );
  const crouch: number = 0.09 * (body.measure.thigh + body.measure.shank);
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return {
    end: end,
    events: [
      { name: "glide", time: SURFACE_GLIDE_ACQUIRE * end },
      ...(braking === 0
        ? []
        : [
            { name: "brake", time: (1 - SURFACE_GLIDE_BRAKE) * end },
            { name: "stop", time: end },
          ]),
    ],
    contacts,
    physicalWindow: null,
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const { distance, acquired, braked } = trajectory.sample(t);
      const angle: number = distance * curvature;
      const half: number = angle / 2;
      const chord: number =
        half === 0 ? distance : (distance * Math.sin(half)) / half;
      const frame: IAutoMovieRigidTransform = {
        position: AutoMovieEngineVector3.add(
          origin.position,
          AutoMovieEngineQuaternion.rotateVector(origin.rotation, {
            x: chord * Math.sin(half),
            y: 0,
            z: chord * Math.cos(half),
          }),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(
          origin.rotation,
          yawed(angle / AutoMovieEngineQuaternion.DEG2RAD),
        ),
      };
      const set: number = share(acquired);
      const finish: number = share(braked);
      const drop: number = crouch * set * (1 - finish);
      const carried: IAutoMovieMotionHumanPosture = carry({
        ...frame,
        position: AutoMovieEngineVector3.add(frame.position, {
          x: 0,
          y: -drop,
          z: 0,
        }),
      });
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...carried.limbs,
      };
      const delta: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        frame.rotation,
        inverse,
      );
      for (const leg of legs) {
        const knee: IAutoMovieHumanLimbGoal = leg.knee;
        const before: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.multiply(delta, leg.entered);
        const rotation: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareSlerp(
            before,
            AutoMovieEngineQuaternion.multiply(frame.rotation, leg.toe),
          )(set);
        const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, leg.local),
        );
        limbs[leg.limb] = {
          ...knee,
          point:
            deck === undefined
              ? contact
              : AutoMovieEngineVector3.subtract(
                  contact,
                  AutoMovieEngineQuaternion.rotateVector(
                    rotation,
                    leg.offset,
                  ),
                ),
          bend: AutoMovieEngineVector3.add(
            frame.position,
            AutoMovieEngineQuaternion.rotateVector(
              delta,
              AutoMovieEngineVector3.subtract(knee.bend, origin.position),
            ),
          ),
          rotation,
        };
      }
      return {
        ...carried,
        pitch: carried.pitch + 7 * set * (1 - finish),
        roll: carried.roll - turnLean * set * (1 - finish),
        limbs,
      };
    },
  };
}
