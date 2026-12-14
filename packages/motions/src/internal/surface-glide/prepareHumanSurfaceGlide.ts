import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSurface,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCarryHumanPosture } from "../body-kinematics/prepareCarryHumanPosture";
import { prepareStandingLegs } from "../foot-support/prepareStandingLegs";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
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
): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null> {
  const { body, entry, params }: typeof context = context;
  const timed: ReturnType<typeof prepareSurfaceGlideClock> = prepareSurfaceGlideClock(
    params,
  );
  if (!timed.success) return timed;
  const motionClock: ISurfaceGlideClock = timed.value;
  const { end, speed, braking } = motionClock;
  const turned: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "turn",
    params.turn ?? 0,
    {
      kind: "range",
      minimum: -180,
      maximum: 180,
      unit: "deg",
    },
  );
  if (!turned.success) return turned;
  const graded: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "grade",
    params.grade ?? 0,
    {
      kind: "range",
      minimum: -20,
      maximum: 20,
      unit: "deg",
    },
  );
  if (!graded.success) return graded;
  const turn: number = turned.value;
  const grade: number = graded.value;
  // A descent glides on the slope the scene declares: the skis bear on
  // its surface, and with no slope under them a grade would carry the
  // body below the level ground it stands on.
  const slope: string | undefined = params.slope;
  if (grade !== 0 && slope === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: "slope",
      value: grade,
      feasible: null,
      reason: `a ${grade} degree descent glides on a slope, and no slope is named under the skis`,
      fix: "name the scene's slope the skis glide on, or glide on level snow",
    }, context.offset, entry.posture.root);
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
    return refuseHumanMotion({
      kind: "base",
      performer: context.subject,
      axis: "base",
      value: entry.base.kind,
      feasible: { kind: "alternatives", values: ["standing"] },
      reason: "a bilateral glide begins on two surface-bearing feet",
      fix: "enter from standing on two feet or continue a bilateral glide",
    }, context.offset, entry.posture.root);

  const start: IAutoMovieMotionHumanPosture = entry.posture;
  const yawed: ReturnType<typeof AutoMovieCoreQuaternion.prepareAxisAngle> =
    AutoMovieCoreQuaternion.prepareAxisAngle(UP);
  const desired: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    yawed(start.yaw),
    AutoMovieCoreQuaternion.prepareAxisAngle(LEFT)(grade),
  );
  const surface: IAutoMovieResult<IGlideSlope | undefined, IAutoMovieMotionError, null> =
    slope === undefined
      ? { success: true, value: undefined }
      : prepareGlideSlope(context, slope, desired);
  if (!surface.success) return surface;
  const deck: IGlideSlope | undefined = surface.value;
  const origin: IAutoMovieRigidTransform = {
    position: AutoMovieCoreVector3.prepareLerp(
      entry.feet.left.ankle,
      entry.feet.right.ankle,
    )(0.5),
    rotation: deck?.rotation ?? desired,
  };
  const carry: ReturnType<ReturnType<typeof prepareCarryHumanPosture>> =
    prepareCarryHumanPosture(origin)(start);
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    origin.rotation,
  );
  const forward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    origin.rotation,
    FORWARD,
  );
  const enteredSpeed: number = Math.max(
    0,
    AutoMovieCoreVector3.dot(entry.velocity.linear, forward),
  );
  const trajectory: ISurfaceGlideTrajectory = motionClock.prepare(enteredSpeed);
  const curvature: number =
    (turn * AutoMovieCoreQuaternion.DEG2RAD) / trajectory.travel;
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
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
    const contact: ReturnType<IGlideSlope["enter"]> =
      deck === undefined
        ? { success: true, value: entered.ankle }
        : deck.enter(
            AutoMovieCoreVector3.add(
              entered.ankle,
              AutoMovieCoreQuaternion.rotateVector(entered.rotation, offset),
            ),
          );
    if (!contact.success) return contact;
    return {
      ...contact,
      value: AutoMovieCoreQuaternion.rotateVector(
        inverse,
        AutoMovieCoreVector3.subtract(contact.value, origin.position),
      ),
    };
  }
  const left: ReturnType<typeof foot> = foot(entry.feet.left, leftOffset);
  if (!left.success) return withContactWarnings(left, surface);
  const right: ReturnType<typeof foot> = foot(entry.feet.right, rightOffset);
  if (!right.success) return withContactWarnings(right, surface, left);
  const warnings: IAutoMovieMotionError[] = [
    ...(surface.warnings ?? []),
    ...(left.warnings ?? []),
    ...(right.warnings ?? []),
  ];
  const leftLocal: IAutoMovieVector3 = left.value;
  const rightLocal: IAutoMovieVector3 = right.value;
  if (
    [leftLocal, rightLocal].some(
      (local: IAutoMovieVector3): boolean => 1 - curvature * local.x <= 0,
    )
  )
    return withContactWarnings(refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: "turn",
      value: turn,
      feasible: null,
      reason: "the glide arc must turn outside both skate or ski paths",
      fix: "use a gentler turn, a longer duration or a higher travel speed",
    }, context.offset, origin.position), { warnings });
  if (deck !== undefined) {
    for (const local of [leftLocal, rightLocal]) {
      const traveled: ReturnType<IGlideSlope["travel"]> =
        deck.travel(origin.position, local, trajectory.travel, curvature);
      if (!traveled.success) return withContactWarnings(traveled, { warnings });
      warnings.push(...(traveled.warnings ?? []));
    }
  }

  function tangent(local: IAutoMovieVector3): IAutoMovieQuaternion {
    return yawed(
      Math.atan2(curvature * local.z, 1 - curvature * local.x) /
        AutoMovieCoreQuaternion.DEG2RAD,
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
    typeof AutoMovieCoreMotionSampling.prepareMinimumJerk
  > = AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const value: IAutoMovieMotionHumanActionPlan = {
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
        position: AutoMovieCoreVector3.add(
          origin.position,
          AutoMovieCoreQuaternion.rotateVector(origin.rotation, {
            x: chord * Math.sin(half),
            y: 0,
            z: chord * Math.cos(half),
          }),
        ),
        rotation: AutoMovieCoreQuaternion.multiply(
          origin.rotation,
          yawed(angle / AutoMovieCoreQuaternion.DEG2RAD),
        ),
      };
      const set: number = share(acquired);
      const finish: number = share(braked);
      const drop: number = crouch * set * (1 - finish);
      const carried: IAutoMovieMotionHumanPosture = carry({
        ...frame,
        position: AutoMovieCoreVector3.add(frame.position, {
          x: 0,
          y: -drop,
          z: 0,
        }),
      });
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...carried.limbs,
      };
      const delta: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        frame.rotation,
        inverse,
      );
      for (const leg of legs) {
        const knee: IAutoMovieHumanLimbGoal = leg.knee;
        const before: IAutoMovieQuaternion =
          AutoMovieCoreQuaternion.multiply(delta, leg.entered);
        const rotation: IAutoMovieQuaternion =
          AutoMovieCoreQuaternion.prepareSlerp(
            before,
            AutoMovieCoreQuaternion.multiply(frame.rotation, leg.toe),
          )(set);
        const contact: IAutoMovieVector3 = AutoMovieCoreVector3.add(
          frame.position,
          AutoMovieCoreQuaternion.rotateVector(frame.rotation, leg.local),
        );
        limbs[leg.limb] = {
          ...knee,
          point:
            deck === undefined
              ? contact
              : AutoMovieCoreVector3.subtract(
                  contact,
                  AutoMovieCoreQuaternion.rotateVector(
                    rotation,
                    leg.offset,
                  ),
                ),
          bend: AutoMovieCoreVector3.add(
            frame.position,
            AutoMovieCoreQuaternion.rotateVector(
              delta,
              AutoMovieCoreVector3.subtract(knee.bend, origin.position),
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
  return withContactWarnings({ success: true, value }, { warnings });
}
