import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BEND_LOWER_REACH } from "../arm-placement/BEND_LOWER_REACH";
import { prepareHumanTrunkResolve } from "../trunk-pose/prepareHumanTrunkResolve";
import { WALK_FROUDE } from "../gait-admission/WALK_FROUDE";
import { prepareWalkReachShort } from "../locomotion/prepareWalkReachShort";
import { walkWalking } from "../locomotion/walkWalking";
import type { IPickUpStepReach } from "./IPickUpStepReach";
import type { PickUpStepDistance } from "./PickUpStepDistance";
import { readPickUpStepReach } from "./readPickUpStepReach";
import { preparePickUpAdjustShoulder } from "../prop-handling/preparePickUpAdjustShoulder";
import type { IStance as IPickUpPostureStance } from "./pick-up-posture/IStance";
import { STEP as PICK_UP_ADJUST_STEP } from "./pick-up-adjust/STEP";
import { STATURE as PICK_UP_ADJUST_STATURE } from "./pick-up-adjust/STATURE";
import { LATERAL as PICK_UP_ADJUST_LATERAL } from "./pick-up-adjust/LATERAL";
import { STEPPING as PICK_UP_ADJUST_STEPPING } from "./pick-up-adjust/STEPPING";

/**
 * A stance that takes one adjustment step toward a grip its arm still misses, a
 * foot stepping toward the wrist's place: the least step whose half, the pelvis
 * riding midway between the feet, brings the shoulder within the arm, up to
 * `STEP`. The foot leaves and lands at `STEPPING` of the reach's time on a
 * minimum-jerk path lifted by the walk's mid-swing clearance; the other foot
 * stays planted. A target `LATERAL` or more from the facing is stepped toward
 * with the foot on its side; nearer the midline, where people choose either
 * foot, with the foot whose step reaches shorter, the one that leaves the most
 * of `STEP` unused, and the reaching side's where both reach alike. A grip one
 * step does not bring within reach is none of a reach's: the person steps
 * closer first.
 * Parameter context: The action's body.
 * Parameter side: The reaching arm.
 * Parameter wrist: Where the wrist must go on the grip, world metres.
 * Parameter stance: The stance to step from.
 * Parameter lifted: Where the wrist must also come by the lift's end, world metres:
 * the step then brings the shoulder within `BEND_LOWER_REACH` of the arm of
 * it, the arm near and not at full extension, or else within the arm
 * (`pickUpStance`). The grip alone when absent.
 * Parameter reach: How near the shoulder must come to the wrist, metres. The arm's
 * length when absent.
 * Parameter accept: Optional admission of the actual stepped base, including
 * another reach adjustment. If the direct step fails, success must stay
 * monotone up to the permitted maximum.
 * Returns: The stepped stance, or null when one step does not reach or the
 * stance places no foot.
 */
export function pickUpAdjustStepped(
  context: Pick<IAutoMovieMotionHumanActionContext<object>, "body">,
  side: AutoMovieHumanSide,
  wrist: IAutoMovieVector3,
  stance: IPickUpPostureStance,
  lifted?: IAutoMovieVector3,
  reach?: number,
  accept?: Accept,
): IPickUpPostureStance | null {
  const readHips: ReturnType<typeof prepareHumanTrunkResolve> =
    prepareHumanTrunkResolve(context.body, ["leftUpperLeg", "rightUpperLeg"]);
  const from: IAutoMovieVector3 = preparePickUpAdjustShoulder(
    side,
    prepareHumanTrunkResolve(context.body, [`${side}UpperArm`]),
  )(stance.posture);
  const flat: IAutoMovieVector3 = {
    x: wrist.x - from.x,
    y: 0,
    z: wrist.z - from.z,
  };
  if (AutoMovieEngineVector3.length(flat) < 1e-9) return null;
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(flat);
  const arm: number =
    context.body.measure.upperArm + context.body.measure.forearm;
  const longest: number =
    (PICK_UP_ADJUST_STEP * context.body.measure.stature) / PICK_UP_ADJUST_STATURE;
  const clearance: number =
    walkWalking(WALK_FROUDE.normal).lift * context.body.measure.hipHeight;

  // A target to the side is stepped toward with the foot on its side;
  // nearer the midline either foot is tried, the reaching side's first.
  const yaw: number = (stance.posture.yaw * Math.PI) / 180;
  const across: number = AutoMovieEngineVector3.dot(toward, {
    x: Math.cos(yaw),
    y: 0,
    z: -Math.sin(yaw),
  });
  const feet: readonly AutoMovieHumanSide[] =
    Math.abs(across) >= Math.sin((PICK_UP_ADJUST_LATERAL * Math.PI) / 180)
      ? [across > 0 ? "left" : "right"]
      : [side, side === "left" ? "right" : "left"];

  // The places the step must bring within reach, each with its reach:
  // the grip within the arm, and the lifted place near full extension or
  // else within the arm.
  const wristReach: IPickUpStepReach = [wrist, reach ?? arm];
  const reaches: readonly (readonly IPickUpStepReach[])[] =
    lifted === undefined
      ? [[wristReach]]
      : [
          [wristReach, [lifted, BEND_LOWER_REACH * arm]],
          [wristReach, [lifted, arm]],
        ];
  const hips: ReturnType<typeof readHips> = readHips(stance.posture);
  const short: ReturnType<typeof prepareWalkReachShort> = prepareWalkReachShort(
    context.body,
  );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const timeOf: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerkTime
  > = AutoMovieEngineMotionSampling.prepareMinimumJerkTime();
  let best: Step = null;
  for (const foot of feet) {
    const taken: Step = take(foot);
    if (taken !== null && (best === null || taken.length < best.length))
      best = taken;
  }
  return best === null ? null : best.stance;

  /**
   * The least step of a foot that reaches, and its stance; null when one step
   * does not.
   */
  function take(foot: AutoMovieHumanSide): Step {
    const leg: Leg = `${foot}Leg`;
    if (stance.posture.limbs[leg] === undefined) return null;
    const fixed: AutoMovieHumanSide = foot === "left" ? "right" : "left";
    const fixedLeg: Leg = `${fixed}Leg`;
    const fixedUpperLeg: number =
      AutoMovieEngineBoneIndex[`${fixed}UpperLeg`];

    // The body with its foot moved `length` along the floor, a share of it.
    function step(
      posture: IAutoMovieMotionHumanPosture,
      length: number,
      ratio: number,
    ): IAutoMovieMotionHumanPosture {
      if (length <= 0 || ratio <= 0) return posture;
      const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[leg];
      if (goal === undefined) return posture;

      // The foot's own progress, by the reach's time at this share of the
      // way.
      const u: number = Math.min(
        1,
        Math.max(
          0,
          (timeOf(ratio) - PICK_UP_ADJUST_STEPPING[0]) /
            (PICK_UP_ADJUST_STEPPING[1] - PICK_UP_ADJUST_STEPPING[0]),
        ),
      );
      const moved: number = length * share(u);
      const shifted: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        posture.root,
        AutoMovieEngineVector3.scale(toward, (length * ratio) / 2),
      );

      // The pelvis comes down as far as either planted leg asks to reach
      // its foot, as a walk's does (`walkReachShort.short`).
      const ankle: Ankle = posture.limbs[fixedLeg];
      const drop: number =
        ankle === undefined
          ? 0
          : Math.max(
              0,
              short(
                readHips({ ...posture, root: shifted })[fixedUpperLeg]!
                  .worldPosition,
                ankle.point,
              ),
            );
      const stepped: IAutoMovieHumanLimbGoal = {
        ...goal,
        point: {
          x: goal.point.x + toward.x * moved,
          y: goal.point.y + clearance * Math.sin(Math.PI * u),
          z: goal.point.z + toward.z * moved,
        },
      };
      return {
        ...posture,
        root: { ...shifted, y: shifted.y - drop },
        limbs:
          foot === "left"
            ? { ...posture.limbs, leftLeg: stepped }
            : { ...posture.limbs, rightLeg: stepped },
      };
    }

    // How far past its reach the furthest place lies, metres.
    const ankle: Ankle = stance.posture.limbs[fixedLeg];
    const hip: IAutoMovieVector3 = hips[fixedUpperLeg]!.worldPosition;
    function dropAt(length: number): number {
      return ankle === undefined || length <= 0
        ? 0
        : Math.max(
            0,
            short(
              AutoMovieEngineVector3.addScaled(hip, toward, length / 2),
              ankle.point,
            ),
          );
    }
    function gap(
      places: readonly IPickUpStepReach[],
      length: number,
    ): number {
      const at: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        from,
        toward,
        length / 2,
      );
      at.y -= dropAt(length);
      return Math.max(
        ...places.map(
          ([place, limit]: IPickUpStepReach): number =>
            AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(place, at),
            ) - limit,
        ),
      );
    }
    let length: PickUpStepDistance = null;
    for (const places of reaches) {
      const direct: PickUpStepDistance = readPickUpStepReach(
        from,
        toward,
        places,
        longest,
      );
      if (direct !== null && dropAt(direct) === 0) {
        length = direct;
        break;
      }
      if (gap(places, longest) <= 0) {
        // The planted leg bends the shoulder path away from the horizontal
        // solution. Refine the feasible length to a tenth of a millimetre.
        length = AutoMovieEngineMath.bracketedBisection(
          (tried: number): boolean => gap(places, tried) > 0,
          0,
          longest,
          1e-4,
        );
        break;
      }
    }
    if (
      accept !== undefined &&
      length !== null &&
      !accept(step(stance.posture, length, 1))
    )
      length = null;
    if (
      length === null &&
      accept !== undefined &&
      accept(step(stance.posture, longest, 1))
    )
      length = AutoMovieEngineMath.bracketedBisection(
        (tried: number): boolean => !accept(step(stance.posture, tried, 1)),
        0,
        longest,
        1e-4,
      );
    if (length === null) return null;
    const travel: number = length;
    return {
      length: travel,
      stance: {
        posture: step(stance.posture, travel, 1),
        at: (
          ratio: number,
          projection?: IAutoMovieMotionHumanPosture.Projection,
        ): IAutoMovieMotionHumanPosture =>
          step(stance.at(ratio, projection), travel, ratio),
        lower: (
          posture: IAutoMovieMotionHumanPosture,
          ratio: number,
          projection?: IAutoMovieMotionHumanPosture.Projection,
        ): IAutoMovieMotionHumanPosture =>
          step(stance.lower(posture, ratio, projection), travel, ratio),
        step: {
          side: foot,
          off: PICK_UP_ADJUST_STEPPING[0],
          on: PICK_UP_ADJUST_STEPPING[1],
        },
      },
    };
  }
}

/**
 * A ready stance and the distance its adjustment foot travels, metres.
 */
interface IStep {
  /**
   * Foot travel along the floor, metres.
   */
  length: number;

  /**
   * The body and its retained step schedule.
   */
  stance: IPickUpPostureStance;
}

/**
 * The requested adjustment may lie beyond a single step.
 */
type Step = IStep | null;

/**
 * The opposite ankle is absent when the entry has no placement for it.
 */
type Ankle = IAutoMovieHumanLimbGoal | undefined;

/**
 * Whether another admitted reach adjustment can use the stepped base.
 */
type Accept = (posture: IAutoMovieMotionHumanPosture) => boolean;

/**
 * A leg goal addressed by the side of its support.
 */
type Leg = `${AutoMovieHumanSide}Leg`;
