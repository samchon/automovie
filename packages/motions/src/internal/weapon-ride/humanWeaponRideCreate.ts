import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCollidersReading } from "../../internal/collider-distance/prepareHumanCollidersReading";
import type { IHumanWeaponRide } from "./IHumanWeaponRide";
import type { IHumanWeaponRideContact } from "./IHumanWeaponRideContact";
import type { IHumanWeaponRideFrame } from "./IHumanWeaponRideFrame";
import type { IHumanWeaponRideProps } from "./IHumanWeaponRideProps";

/*
 * A stopped weapon riding the body it met: after a strike's limb has stopped on
 * another person, that person keeps moving (a cover still closing, a trunk
 * still turning), and a limb held at the world point of the contact would be
 * run through by the surface it rests on. The ride gives the limb's goal way
 * before that surface.
 *
 * The contact is one-sided: the met segment's rigid motion since the stop, read
 * at the weapon's point nearest the met body, is applied to the limb's goal
 * only along the contact normal (out of the met body toward the weapon) and
 * only outward, so the limb is pushed off by a surface advancing into it from
 * any side (a covering glove closing across the line as much as one coming down
 * it) and is never dragged after one that withdraws, the non-penetration
 * constraint of a frictionless contact. The push is what the surface has
 * advanced along the normal less what the law's own goal has moved away from
 * the contact along it since the stop: whole while the weapon rests on the
 * surface for the dwell (StrikingStroke.DWELL), gone once the law's
 * withdrawal outruns the surface, and held where the law's path would carry the
 * limb back into the surface (a guard that lies beyond a contact made early,
 * near the striker's own body).
 *
 * The contact at the stop, the met segment's frame there and the law's goal
 * there are solved when the ride is made, which the striking plan does when it
 * is prepared. A pose then reads the met segment at its own second less a lag
 * of two steps: two people's poses can each depend on the other's (each rides
 * the other's arm), and the lag makes every such read reach a strictly earlier
 * second, until one falls before its stop and reads nothing back.
 */

/**
 * Half the lag behind the shown second, seconds: half the 1/120 s step of the
 * performance's contact resolution, so the lag is one resolution step.
 */
const HUMAN_WEAPON_RIDE_STEP: number = 1 / 240;

/**
 * Build a ride: the contact at the stop, the met segment's frame there and
 * the law's goal there, each solved once.
 * Parameter props: The stop, the met person and the weapon's axis.
 * Returns: The ride.
 */
export function humanWeaponRideCreate(
  props: IHumanWeaponRideProps,
): IHumanWeaponRide {
  const met: IHumanWeaponRideContact | null = contact(props);
  if (met === null)
    return {
      carry:
        (): ((
          posture: IAutoMovieMotionHumanPosture,
        ) => IAutoMovieMotionHumanPosture) =>
        (posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture =>
          posture,
    };
  // Bound after narrowing: the hoisted `frame` below reads it.
  const bone: number = AutoMovieEngineBoneIndex[met.bone];
  const requested: readonly AutoMovieHumanoidBone[] = [met.bone];
  const other: IAutoMovieMotionHumanPerformerReader = props.other();
  const bones = other.prepareBones(requested);
  function frame(t: number): IHumanWeaponRideFrame {
    const resolved: IAutoMovieResolvedBone = bones(t)[bone]!;
    return {
      position: resolved.worldPosition,
      rotation: resolved.worldRotation,
    };
  }
  const pushed: (now: IHumanWeaponRideFrame, withdrawn: number) => number =
    prepareHumanWeaponRidePush(met, frame(props.stop));
  const held: IAutoMovieVector3 = props.goal(props.stop);
  const stop: number = props.stop;
  return {
    carry: (limb: AutoMovieHumanLimb) => {
      const at: ILimb = prepareLimb(limb);
      return (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        const goal: IAutoMovieHumanLimbGoal | undefined = at.goal(
          posture.limbs,
        );
        const lagged: number = t - 2 * HUMAN_WEAPON_RIDE_STEP;
        if (goal === undefined || goal.on !== undefined || lagged <= stop)
          return posture;
        const push: number = pushed(
          frame(lagged),
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(goal.point, held),
            met.normal,
          ),
        );
        if (push === 0) return posture;
        const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          met.normal,
          push,
        );
        return {
          ...posture,
          limbs: at.moved(posture.limbs, {
            ...goal,
            point: AutoMovieEngineVector3.add(goal.point, shift),
            bend: AutoMovieEngineVector3.add(goal.bend, shift),
          }),
        };
      };
    },
  };
}

/**
 * One limb of a posture's goals.
 */
interface ILimb {
  /**
   * Its goal.
   */
  goal: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ) => IAutoMovieHumanLimbGoal | undefined;

  /**
   * The goals with another of its own.
   */
  moved: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    goal: IAutoMovieHumanLimbGoal,
  ) => IAutoMovieMotionHumanPosture["limbs"];
}

/**
 * A limb's field of a posture's goals.
 */
function prepareLimb(limb: AutoMovieHumanLimb): ILimb {
  switch (limb) {
    case "leftArm":
      return {
        goal: (limbs) => limbs.leftArm,
        moved: (limbs, leftArm) => ({ ...limbs, leftArm }),
      };
    case "rightArm":
      return {
        goal: (limbs) => limbs.rightArm,
        moved: (limbs, rightArm) => ({ ...limbs, rightArm }),
      };
    case "leftLeg":
      return {
        goal: (limbs) => limbs.leftLeg,
        moved: (limbs, leftLeg) => ({ ...limbs, leftLeg }),
      };
    case "rightLeg":
      return {
        goal: (limbs) => limbs.rightLeg,
        moved: (limbs, rightLeg) => ({ ...limbs, rightLeg }),
      };
  }
}

/**
 * How far the met surface pushes the limb out along the contact normal: the
 * contact point carried by the met segment's rigid motion from its frame at
 * the stop to its frame now, read along the normal, less how far the law's
 * own goal has withdrawn along it, and never negative.
 * Parameter met: The contact at the stop.
 * Parameter first: The met segment's frame at the stop.
 * Returns: The push, metres, zero or more, at the segment's frame of a second
 * and how far the law's goal has moved out along the normal since the stop,
 * metres.
 */
function prepareHumanWeaponRidePush(
  met: Pick<IHumanWeaponRideContact, "point" | "normal">,
  first: IHumanWeaponRideFrame,
): (now: IHumanWeaponRideFrame, withdrawn: number) => number {
  const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    first.rotation,
  );
  const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    met.point,
    first.position,
  );
  return (now: IHumanWeaponRideFrame, withdrawn: number): number => {
    const carried: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      now.position,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(now.rotation, unturn),
        reach,
      ),
    );
    const advanced: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(carried, met.point),
      met.normal,
    );
    return Math.max(0, advanced - withdrawn);
  };
}

/**
 * The step of the central differences that read the met surface's normal,
 * metres: 1 mm, well under every collider radius, so both samples lie on the
 * same side of the surface the weapon touches.
 */
const NORMAL_STEP: number = 0.001;

/**
 * The intervals the weapon's axis is sampled in for its point nearest the met
 * body.
 */
const AXIS_SAMPLES: number = 8;

/**
 * The contact at the stop: the point of the weapon's axis nearest the met
 * body, and the unit normal out of that body toward the weapon, the gradient
 * of the body's signed distance as the axis is translated (central
 * differences of NORMAL_STEP). Null when the gradient vanishes, where no side
 * of the surface is defined and nothing is carried.
 */
function contact(props: IHumanWeaponRideProps): IHumanWeaponRideContact | null {
  const other: IAutoMovieMotionHumanPerformerReader = props.other();
  const bones: IAutoMovieResolvedBones = other.prepareBones(
    other.body.colliders.bones,
  )(props.stop);
  const geometry: ReturnType<ReturnType<typeof prepareHumanCollidersReading>> =
    prepareHumanCollidersReading(other.body)(bones);
  const [a, b] = props.axis(props.stop);
  const along: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(a, b);
  function gap(shift: IAutoMovieVector3): number {
    return geometry.segment(
      AutoMovieEngineVector3.add(a, shift),
      AutoMovieEngineVector3.add(b, shift),
    ).distance;
  }
  function axis(k: 0 | 1 | 2): IAutoMovieVector3 {
    return {
      x: k === 0 ? NORMAL_STEP : 0,
      y: k === 1 ? NORMAL_STEP : 0,
      z: k === 2 ? NORMAL_STEP : 0,
    };
  }
  function slope(k: 0 | 1 | 2): number {
    return gap(axis(k)) - gap(AutoMovieEngineVector3.scale(axis(k), -1));
  }
  const gradient: IAutoMovieVector3 = {
    x: slope(0),
    y: slope(1),
    z: slope(2),
  };
  if (AutoMovieEngineVector3.length(gradient) <= 1e-9) return null;
  let point: IAutoMovieVector3 = a;
  let least: number = Number.POSITIVE_INFINITY;
  for (let i: number = 0; i <= AXIS_SAMPLES; i++) {
    const at: IAutoMovieVector3 = along(i / AXIS_SAMPLES);
    const d: number = geometry.segment(at, at).distance;
    if (d < least) {
      least = d;
      point = at;
    }
  }
  return {
    point,
    normal: AutoMovieEngineVector3.normalize(gradient),
    bone: geometry.segment(a, b).bone,
  };
}
