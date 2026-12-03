import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSpacecraftGlide,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import {
  prepareAlignHumanHandSurface,
} from "../../posture/internal/prepareAlignHumanHandSurface";
import { prepareHumanShapeBlend } from "../../posture/internal/prepareHumanShapeBlend";
import { SpacecraftGlideData } from "./SpacecraftGlideData";
import { spacecraftGlideClock } from "./spacecraftGlideClock";

/*
 * An opt-in law for one coast inside a stationary spacecraft. NASA-STD-3001
 * Volume 2 sections 8.5.2 and 8.5.5 describe handholds as starting and stopping
 * aids in microgravity
 * (https://www.nasa.gov/reference/8-0-architecture-vol-2/). The law stages one
 * hand delivering the departure impulse and the same hand absorbing the stop.
 * An author supplies the two contact durations and the grip's midpoint
 * clearance, with the body already staged by the first rail and a clear
 * corridor between the two. The kinematic staging assumes zero apparent gravity
 * and a stationary, upright entry. Full-body clearance, contact forces and
 * transitions into or out of the clip require separate staging.
 */
export const spacecraftGlide: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSpacecraftGlide> =
  {
    name: "spacecraftGlide",
    interrupts: {},
    plan,
  };
/*
 * Resolve the handrails once, then evaluate an analytic root path and one grip
 * goal.
 */
function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSpacecraftGlide>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanSpacecraftGlide = context.params;
  const clock: spacecraftGlideClock.IClock = spacecraftGlideClock(p);
  const { catchAt, end } = clock;

  const craft: IAutoMovieMotionHumanPropReader = context.prop(p.spacecraft);
  if (
    craft.prop.fixed !== true ||
    craft.prop.motion !== undefined ||
    craft.prop.worn !== undefined ||
    craft.prop.mounted !== undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "spacecraft",
      value: p.spacecraft,
      reason: "the straight transfer assumes stationary rails in a fixed cabin",
      fix: "stage the spacecraft as a fixed prop without a motion path or moving parent",
    });
  const frame: IAutoMovieRigidTransform = craft.frame(context.offset);
  const departure: IAutoMovieAffordance = rail(craft, p.departure, "departure");
  const arrival: IAutoMovieAffordance = rail(craft, p.arrival, "arrival");
  const start: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      departure.frame.translation,
    ),
  );
  const delta: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    AutoMovieEngineVector3.subtract(
      arrival.frame.translation,
      departure.frame.translation,
    ),
  );
  const distance: number = AutoMovieEngineVector3.length(delta);
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(delta);
  const inward: IAutoMovieVector3 = axis(frame, departure, {
    x: 0,
    y: 1,
    z: 0,
  });
  const along: IAutoMovieVector3 = axis(frame, departure, { x: 1, y: 0, z: 0 });
  const arrivalInward: IAutoMovieVector3 = axis(frame, arrival, {
    x: 0,
    y: 1,
    z: 0,
  });
  const arrivalAlong: IAutoMovieVector3 = axis(frame, arrival, {
    x: 1,
    y: 0,
    z: 0,
  });
  if (
    distance <= SpacecraftGlideData.LENGTH ||
    Math.abs(direction.y) > SpacecraftGlideData.SINE ||
    Math.abs(AutoMovieEngineVector3.dot(direction, along)) <
      SpacecraftGlideData.COSINE ||
    AutoMovieEngineVector3.dot(inward, arrivalInward) <
      SpacecraftGlideData.COSINE ||
    Math.abs(AutoMovieEngineVector3.dot(arrivalAlong, along)) <
      SpacecraftGlideData.COSINE
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "arrival",
      value: p.arrival,
      reason:
        "the two rail centres must be distinct and collinear along their horizontal runs, with matching outward normals",
      fix: "choose the two aligned interior rails on the same cabin wall",
    });

  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  if (
    entry.rotation !== undefined ||
    Math.abs(entry.pitch) > SpacecraftGlideData.ANGLE ||
    Math.abs(entry.roll) > SpacecraftGlideData.ANGLE ||
    AutoMovieEngineVector3.length(context.entry.velocity.linear) >
      SpacecraftGlideData.LENGTH ||
    AutoMovieEngineVector3.length(context.entry.velocity.angular) >
      (SpacecraftGlideData.ANGLE * Math.PI) / 180
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "entry",
      value: context.entry.base.kind,
      reason:
        "the staged push starts upright and at rest with the hand at the departure rail",
      fix: "place the performer upright beside the departure rail before the start of this clip",
    });
  const trajectory: spacecraftGlideClock.ITrajectory = clock.prepare(distance);
  const surface: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
    context.body,
    p.hand,
    "grip",
  )();
  const turn: IAutoMovieQuaternion = prepareAlignHumanHandSurface(surface)({
    normal: AutoMovieEngineVector3.scale(inward, -1),
    forward: along,
  });
  const gripOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    turn,
    surface.point,
  );
  const shoulder: IAutoMovieVector3 = context.body.poseResolution.resolveMap(
    context.entry.pose,
  )[
    p.hand === "left"
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm
  ]!.worldPosition;
  const departureWrist: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    AutoMovieEngineVector3.subtract(start, gripOffset),
    shoulder,
  );
  const rampShift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    direction,
    trajectory.rampDistance,
  );
  const reach: number = Math.max(
    AutoMovieEngineVector3.length(departureWrist),
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(departureWrist, rampShift),
    ),
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.add(departureWrist, rampShift),
    ),
  );
  const armLength: number =
    context.body.measure.upperArm + context.body.measure.forearm;
  if (reach > armLength + SpacecraftGlideData.LENGTH)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "entry",
      value: reach,
      feasible: { kind: "range", minimum: 0, maximum: armLength, unit: "m" },
      reason:
        "a rail contact phase puts the wrist beyond the fully extended arm",
      fix: "stage the shoulder closer to the rails or reduce the distance covered during push and brake",
    });

  // At mid-coast the unshifted wrist has its departure offset from the
  // shoulder again. Intersect the inward line at that offset with the arm's
  // full-extension sphere to find the greatest inward clearance.
  const inwardOffset: number = AutoMovieEngineVector3.dot(
    departureWrist,
    inward,
  );
  const perpendicular: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    departureWrist,
    AutoMovieEngineVector3.scale(inward, inwardOffset),
  );
  const clearanceLimit: number = Math.max(
    0,
    Math.sqrt(
      Math.max(
        0,
        armLength ** 2 -
          AutoMovieEngineVector3.dot(perpendicular, perpendicular),
      ),
    ) - inwardOffset,
  );
  const clearance: number = p.handClearance;
  if (clearance <= 0 || clearance > clearanceLimit)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "handClearance",
      value: clearance,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: clearanceLimit,
        unit: "m",
        open: "minimum",
      },
      reason:
        "the inward clearance must be positive and put the midpoint wrist within the fully extended arm",
      fix: "give a positive clearance within reach or adjust the starting shoulder position",
    });

  const origin: IAutoMovieVector3 =
    context.entry.pose.root?.translation ?? entry.root;
  const bendOffset: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(
      inward,
      -context.body.measure.shoulderHalfWidth,
    ),
    { x: 0, y: -context.body.measure.forearm, z: 0 },
  );
  const relaxed: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    p.hand,
    "relaxed",
  );
  const closed: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    p.hand,
    "fist",
  );
  const releaseHand = prepareHumanShapeBlend(closed, relaxed);
  const initialJoints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of context.entry.pose.joints)
    initialJoints[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  const part: PlanPart = `${p.hand}Hand`;
  const limb: "leftArm" | "rightArm" = p.hand === "left"
    ? "leftArm"
    : "rightArm";
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();

  return {
    end,
    events: [
      { name: "release", time: p.ramp },
      { name: "catch", time: catchAt },
      { name: "stop", time: end },
    ],
    contact: "catch",
    contacts: [
      {
        part,
        kind: "grip",
        start: 0,
        end: p.ramp / end,
        support: { kind: "prop", subject: p.spacecraft },
      },
      {
        part,
        kind: "grip",
        start: catchAt / end,
        end: 1,
        support: { kind: "prop", subject: p.spacecraft },
      },
    ],
    base: { kind: "hanging" },
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const { time, ratio, travel, open } = trajectory.sample(t);
      const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        origin,
        AutoMovieEngineVector3.scale(direction, travel),
      );

      // The hand leaves and approaches the rail at zero world velocity.
      const grip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          start,
          AutoMovieEngineVector3.scale(delta, share(ratio)),
        ),
        AutoMovieEngineVector3.scale(inward, clearance * open),
      );
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...initialJoints,
        ...releaseHand(open),
      };

      // Retain the entry's joint attitude and heading. No planted foot goal
      // follows the body into the cabin's zero-gravity interval.
      return {
        root,
        yaw: entry.yaw,
        pitch: entry.pitch,
        roll: entry.roll,
        joints,
        limbs: {
          [limb]: {
            point: AutoMovieEngineVector3.subtract(grip, gripOffset),
            rotation: turn,
            contact: surface.point,
            bend: AutoMovieEngineVector3.add(grip, bendOffset),
            planted: time < p.ramp || time >= catchAt,
          },
        },
      };
    },
  };
}

/*
 * Read a named fixed mobility aid from a prop's affordances.
 */
function rail(
  craft: IAutoMovieMotionHumanPropReader,
  id: string,
  field: RailField,
): IAutoMovieAffordance {
  const found: IAutoMovieAffordance | undefined = craft.prop.affordances?.find(
    (candidate: IAutoMovieAffordance): boolean => candidate.id === id,
  );
  if (
    found === undefined ||
    (found.kind !== "bar" && found.kind !== "handle") ||
    found.rides !== undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: field,
      value: id,
      reason: "the named contact must be a rail fixed directly to the cabin",
      fix: "name a bar or handle that stays fixed in the spacecraft's frame",
    });
  return found;
}
/*
 * Turn a rail-local axis into the placed spacecraft's world frame.
 */
function axis(
  spacecraft: IAutoMovieRigidTransform,
  rail: IAutoMovieAffordance,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(
    spacecraft.rotation,
    AutoMovieEngineQuaternion.rotateVector(rail.frame.rotation, local),
  );
}

/*
 * The alternatives of `PlanPart`'s site.
 */
type PlanPart = "leftHand" | "rightHand";

/*
 * The alternatives of `RailField`'s site.
 */
type RailField = "departure" | "arrival";
