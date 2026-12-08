import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWorkoutEquipment,
  IAutoMovieMotionHumanWorkoutKind,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { prepareExerciseKeyMean } from "../../exercise-keys/prepareExerciseKeyMean";
import { prepareHumanFloorRestHeight } from "../../floor-support/prepareHumanFloorRestHeight";
import { readGymnasticsWheelLaidHeight } from "../../gymnastics-wheel/readGymnasticsWheelLaidHeight";
import { prepareStrikingTrunkBones } from "../../striking-body/prepareStrikingTrunkBones";
import { WORKOUT_EQUIPMENT_BACK_BONES } from "../apparatus/WORKOUT_EQUIPMENT_BACK_BONES";
import { WORKOUT_EQUIPMENT_DEFAULT_HEIGHT_RATIO } from "../apparatus/WORKOUT_EQUIPMENT_DEFAULT_HEIGHT_RATIO";
import { WORKOUT_EQUIPMENT_LOCKOUT_DROP } from "../apparatus/WORKOUT_EQUIPMENT_LOCKOUT_DROP";
import { WORKOUT_EQUIPMENT_LOCKOUT_RISE } from "../apparatus/WORKOUT_EQUIPMENT_LOCKOUT_RISE";
import { WORKOUT_EQUIPMENT_STEP_ANGLE } from "../apparatus/WORKOUT_EQUIPMENT_STEP_ANGLE";
import { WORKOUT_EQUIPMENT_THRUST_DROP } from "../apparatus/WORKOUT_EQUIPMENT_THRUST_DROP";
import { prepareWorkoutEquipmentFlatBack } from "../apparatus/prepareWorkoutEquipmentFlatBack";
import { readWorkoutEquipmentBackHeight } from "../apparatus/readWorkoutEquipmentBackHeight";
import { WORKOUT_FLOOR_REACH_RATIO } from "../floor/WORKOUT_FLOOR_REACH_RATIO";
import { prepareWorkoutPitchedPlank } from "../floor/prepareWorkoutPitchedPlank";
import { createWorkoutStep } from "../phase/createWorkoutStep";

/**
 * Bench and box rows solve their joint keys from the support height. The hip
 * thrust follows Contreras et al. (Journal of Applied Biomechanics 32:254?260,
 * 2016, Methods and Figure 1). Its lockout allowances are staging values. An
 * unnamed support uses one quarter of the person's stature.
 */
export const WORKOUT_EQUIPMENT_ROWS: Readonly<
  Record<
    IAutoMovieMotionHumanWorkoutEquipment.Name,
    IAutoMovieMotionHumanWorkoutKind
  >
> = {
  /**
   * A step-up: the right foot on the box, the body raised over it until that
   * leg is straight, and lowered.
   */
  stepUp: {
    base: "standing",
    anchor: "bar",
    pin: ["rightFoot"],
    rise: (body: IAutoMovieMotionHumanBody): number =>
      body.measure.ankleHeight,
    // The right foot bears on the box throughout; the left stands on the
    // floor at the bottom and is lifted with the body at the top.
    supports: [
      { part: "rightFoot", kind: "plant", prop: true },
      { part: "leftFoot", kind: "plant", at: ["down"] },
    ],
    enter: 1,
    count: 5,
    route: (
      body: IAutoMovieMotionHumanBody,
      support?: number,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => {
      // The hip and knee that lift the foot by the box's height over an
      // upright shank, the other leg straight to the floor: past a level
      // thigh the knee rises above the hip, up to `STEP` degrees.
      const height: number = high(body, support);
      const reach: number =
        body.measure.thigh * (1 - Math.cos((WORKOUT_EQUIPMENT_STEP_ANGLE * Math.PI) / 180));
      // A box top under the floor is no step up, and one above the lifted
      // foot's reach is too high: both are refused, the range stated.
      if (height < 0 || height > reach)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "on",
          value: height,
          feasible: { kind: "range", minimum: 0, maximum: reach, unit: "m" },
          reason: `the box's top is ${height.toFixed(3)} m high, outside the 0 to ${reach.toFixed(3)} m this body's foot is lifted to with the thigh ${WORKOUT_EQUIPMENT_STEP_ANGLE} degrees up`,
          fix: "step onto a lower box, or a lower face of this one",
        });
      const bent: number =
        (Math.acos(1 - height / body.measure.thigh) * 180) / Math.PI;
      const keyed: ReturnType<typeof prepareExerciseKeyFrom> =
        prepareExerciseKeyFrom(body);
      return [
        createWorkoutStep(
          keyed({}, { elbow: 20 }, {}, { hip: bent, knee: bent }),
          1,
          "lower",
          "down",
        ),
        createWorkoutStep(
          keyed({}, { elbow: 20 }, { hip: 15, knee: 30 }, {}),
          1,
          "step",
          "up",
          0.3,
        ),
      ];
    },
  },

  /**
   * An incline push-up: the hands on the bench, the toes on the floor.
   */
  inclinePushUp: {
    base: "leaning",
    anchor: "bar",
    pin: ["leftHand", "rightHand"],
    rise: readGymnasticsWheelLaidHeight,
    supports: [
      { part: "leftHand", kind: "plant", prop: true },
      { part: "rightHand", kind: "plant", prop: true },
      { part: "leftFoot", kind: "plant" },
      { part: "rightFoot", kind: "plant" },
    ],
    enter: 1.5,
    count: 5,
    route: (
      body: IAutoMovieMotionHumanBody,
      support?: number,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(
        prepareWorkoutPitchedPlank(
          body,
          high(body, support) +
            WORKOUT_FLOOR_REACH_RATIO *
              (body.measure.upperArm + body.measure.forearm),
          prone(body, 5, 0),
        ),
        1,
        "press",
        "top",
      ),
      createWorkoutStep(
        prepareWorkoutPitchedPlank(
          body,
          high(body, support) + body.measure.forearm,
          prone(body, 100, 60),
        ),
        1,
        "lower",
        "bottom",
      ),
    ],
  },

  /**
   * A decline push-up: the toes on the bench, the hands on the floor.
   */
  declinePushUp: {
    base: "leaning",
    anchor: "bar",
    pin: ["leftToes", "rightToes"],
    rise: (body: IAutoMovieMotionHumanBody): number =>
      body.measure.ankleHeight / 4,
    hands: true,
    supports: [
      { part: "leftHand", kind: "plant" },
      { part: "rightHand", kind: "plant" },
      { part: "leftFoot", kind: "plant", prop: true },
      { part: "rightFoot", kind: "plant", prop: true },
    ],
    enter: 1.5,
    count: 5,
    route: (
      body: IAutoMovieMotionHumanBody,
      support?: number,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(
        prepareWorkoutPitchedPlank(
          body,
          WORKOUT_FLOOR_REACH_RATIO *
            (body.measure.upperArm + body.measure.forearm) -
            high(body, support),
          prone(body, 5, 0),
        ),
        1,
        "press",
        "top",
      ),
      createWorkoutStep(
        prepareWorkoutPitchedPlank(
          body,
          body.measure.forearm - high(body, support),
          prone(body, 100, 60),
        ),
        1,
        "lower",
        "bottom",
      ),
    ],
  },

  /**
   * A hip thrust: the upper back on the bench's edge, the feet on the floor,
   * the hips driven up until the trunk and the thighs are one line, held half
   * a second, and lowered.
   */
  hipThrust: {
    base: "lying",
    anchor: "bar",
    pin: WORKOUT_EQUIPMENT_BACK_BONES,
    rise: readWorkoutEquipmentBackHeight,
    supports: [
      { part: "back", kind: "lie", prop: true },
      { part: "leftFoot", kind: "plant" },
      { part: "rightFoot", kind: "plant" },
    ],
    enter: 2.4,
    count: 5,
    route: (
      body: IAutoMovieMotionHumanBody,
      support?: number,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => {
      const keys: IAutoMovieMotionHumanExerciseKey.IKey[] = thrust(
        body,
        support,
      );
      return [
        createWorkoutStep(keys[0]!, 1, "lower", "down"),
        createWorkoutStep(keys[1]!, 1, "thrust", "lockout", 0.5),
      ];
    },
  },
};

/**
 * The support's height above the floor.
 */
function high(
  body: IAutoMovieMotionHumanBody,
  support: number | undefined,
): number {
  return support ?? WORKOUT_EQUIPMENT_DEFAULT_HEIGHT_RATIO * body.measure.stature;
}

/**
 * A straight body on its hands and toes at a pitch, the arms hanging to the
 * hands.
 */
function prone(body: IAutoMovieMotionHumanBody, elbow: number, drop: number) {
  const keyed: ReturnType<typeof prepareExerciseKeyFrom> =
    prepareExerciseKeyFrom(body);
  return (pitch: number): IAutoMovieMotionHumanExerciseKey.IKey =>
    keyed(
      { pitch, neck: -20 },
      { toes: 70, shoulder: pitch - drop, elbow, wrist: -90 },
    );
}

/**
 * The hip joints.
 */
const HIPS: readonly AutoMovieHumanoidBone[] = [
  "leftUpperLeg",
  "rightUpperLeg",
];

/**
 * Degrees to radians.
 */
function rad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Radians to degrees.
 */
function deg(radians: number): number {
  return (radians * 180) / Math.PI;
}

/**
 * A hip thrust's two postures on a body and an edge: the bottom, then the
 * lockout.
 *
 * In the sagittal plane, from the back's joint toward the feet: the hip
 * joints are the lying body's own offset turned down by the trunk's angle; at
 * the lockout the thighs continue the trunk and the shanks are upright, so
 * the angle is the one that puts the ankles at their standing height; at the
 * bottom the trunk is turned further down and the two-link leg is solved from
 * the hip joints onto the lockout's ankles.
 */
function thrust(
  body: IAutoMovieMotionHumanBody,
  support: number | undefined,
): IAutoMovieMotionHumanExerciseKey.IKey[] {
  const lying: IAutoMovieMotionHumanPosture = prepareWorkoutEquipmentFlatBack(
    body,
  );
  const bones: ReturnType<ReturnType<typeof prepareStrikingTrunkBones>> =
    prepareStrikingTrunkBones(
      body,
      [...WORKOUT_EQUIPMENT_BACK_BONES, ...HIPS].filter(
        (
          value: AutoMovieHumanoidBone,
          at: number,
          list: readonly AutoMovieHumanoidBone[],
        ): boolean => list.indexOf(value) === at,
      ),
    )(lying);
  const pivot: IAutoMovieVector3 = prepareExerciseKeyMean(
    body,
    WORKOUT_EQUIPMENT_BACK_BONES,
  )(lying, bones);
  const hip: IAutoMovieVector3 = prepareExerciseKeyMean(body, HIPS)(
    lying,
    bones,
  );
  const along: number = Math.abs(hip.z - pivot.z);
  const up: number = hip.y - pivot.y;
  const thigh: number = body.measure.thigh;
  const shank: number = body.measure.shank;
  const edge: number = high(body, support);
  const backed: number = prepareHumanFloorRestHeight(body)(lying) + pivot.y;
  const top: number = edge + backed;
  // The hip joints from the back's joint with the trunk turned down.
  function hips(angle: number): IThrustFrom {
    return {
      forth: along * Math.cos(rad(angle)) + up * Math.sin(rad(angle)),
      up: -along * Math.sin(rad(angle)) + up * Math.cos(rad(angle)),
    };
  }
  // The ankles above their standing height at a lockout of that angle.
  function over(angle: number): number {
    return (
      top +
      hips(angle).up -
      thigh * Math.sin(rad(angle)) -
      shank -
      body.measure.ankleHeight
    );
  }
  if (over(-WORKOUT_EQUIPMENT_LOCKOUT_RISE) < 0 || over(WORKOUT_EQUIPMENT_LOCKOUT_DROP) > 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "on",
      value: edge,
      feasible: {
        kind: "range",
        minimum: edge - over(-WORKOUT_EQUIPMENT_LOCKOUT_RISE),
        maximum: edge - over(WORKOUT_EQUIPMENT_LOCKOUT_DROP),
        unit: "m",
      },
      reason: `the edge is ${edge.toFixed(3)} m high, and this body's lockout over upright shanks needs one between ${(edge - over(-WORKOUT_EQUIPMENT_LOCKOUT_RISE)).toFixed(3)} m and ${(edge - over(WORKOUT_EQUIPMENT_LOCKOUT_DROP)).toFixed(3)} m`,
      fix: "lean on a bench or a box whose top is about as high as this body's knee",
    });
  let low: number = -WORKOUT_EQUIPMENT_LOCKOUT_RISE;
  let highest: number = WORKOUT_EQUIPMENT_LOCKOUT_DROP;
  for (let i: number = 0; i < 40; i++) {
    const middle: number = (low + highest) / 2;
    if (over(middle) > 0) low = middle;
    else highest = middle;
  }
  const locked: number = (low + highest) / 2;
  const atLock: IThrustFrom = hips(locked);
  const feet: IThrustFrom = {
    forth: atLock.forth + thigh * Math.cos(rad(locked)),
    up: atLock.up - thigh * Math.sin(rad(locked)) - shank,
  };

  // The bottom: the trunk turned further down, the hip joints kept as
  // high above the floor as when the body lies on it.
  let sunk: number = locked + WORKOUT_EQUIPMENT_THRUST_DROP;
  while (sunk > locked && top + hips(sunk).up < backed + up) sunk -= 1;
  const from: IThrustFrom = hips(sunk);
  const reach: number = Math.min(
    thigh + shank,
    Math.hypot(feet.forth - from.forth, feet.up - from.up),
  );
  const raised: number =
    deg(Math.atan2(feet.up - from.up, feet.forth - from.forth)) +
    deg(
      Math.acos(
        (thigh * thigh + reach * reach - shank * shank) / (2 * thigh * reach),
      ),
    );
  const knee: number =
    180 -
    deg(
      Math.acos(
        (thigh * thigh + shank * shank - reach * reach) / (2 * thigh * shank),
      ),
    );
  const keyed: ReturnType<typeof prepareExerciseKeyFrom> =
    prepareExerciseKeyFrom(body);
  return [
    keyed(
      { pitch: -90 + sunk },
      {
        hip: raised + sunk,
        knee,
        ankle: -(raised - knee + 90),
        elbow: 30,
      },
    ),
    keyed({ pitch: -90 + locked }, { knee: 90 - locked, elbow: 30 }),
  ];
}

/**
 * The record of `IThrustFrom`'s site.
 */
type IThrustFrom = { forth: number; up: number };
