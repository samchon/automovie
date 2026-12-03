import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import type { HumanLungePivot } from "./HumanLungePivot";
import type { HumanRideHands } from "./HumanRideHands";

/*
 * The lunge's hands and feet records (`HumanLunge`): the feet's plant windows
 * between their pivot swings, the whip hand's grip and the line hand's contact
 * check.
 */
export namespace HumanLungeHands {
  /*
   * The feet's plant windows: each foot on the ground from the action's start
   * to its first swing, between its swings, and from its last to the end.
   * Parameter schedule: The pivot steps.
   * Parameter duration: The action's length.
   * Returns: The windows, shares of the action.
   */
  export function plants(
    schedule: HumanLungePivot.ISchedule,
    duration: number,
  ): IAutoMovieMotionHumanContactWindow[] {
    const windows: IAutoMovieMotionHumanContactWindow[] = [];
    for (const side of SIDES) {
      let start: number = 0;
      for (const pivot of schedule.steps) {
        const lift: number =
          pivot.start + (side === pivot.lead ? 0 : schedule.swing);
        windows.push(plant(side, start / duration, lift / duration));
        start = lift + schedule.swing;
      }
      windows.push(plant(side, start / duration, 1));
    }
    return windows;
  }

  /*
   * The whip hand's grip: at the hips' side and front, its shaft aimed down
   * toward the quarters.
   * Parameter body: The body.
   * Parameter side: The whip hand.
   * Returns: The grip the hand closes on, by the stance, facing the horse.
   */
  export function prepareWhip(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanMountRider.IHoldGrip {
    const sign: number = side === "left" ? 1 : -1;
    const hip: number = body.measure.hipHeight;
    const down: number = (WHIP.down * Math.PI) / 180;
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
      UP,
    )(sign * WHIP.turn);
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanMountRider.IHoldGrip => {
      const yaw: number = (posture.yaw * Math.PI) / 180;
      const forward: IAutoMovieVector3 = {
        x: Math.sin(yaw),
        y: 0,
        z: Math.cos(yaw),
      };
      const out: IAutoMovieVector3 = {
        x: sign * forward.z,
        y: 0,
        z: -sign * forward.x,
      };
      const point: IAutoMovieVector3 = {
        x: posture.root.x + (forward.x * WHIP.forward + out.x * WHIP.out) * hip,
        y: WHIP.height * hip,
        z: posture.root.z + (forward.z * WHIP.forward + out.z * WHIP.out) * hip,
      };
      const level: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        turn,
        forward,
      );
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(level, Math.cos(down)),
        AutoMovieEngineVector3.scale(UP, -Math.sin(down)),
      );
      const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(out, -1);
      return {
        point,
        axis,
        normal: AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.addScaled(
            inward,
            axis,
            -AutoMovieEngineVector3.dot(inward, axis),
          ),
        ),
      };
    };
  }

  /*
   * Refuse a fully held line hand that misses the line.
   * Parameter body: The body.
   * Parameter side: The line hand.
   * Parameter name: The line's name for the refusal.
   * Returns: The check of the displayed posture against the line's grip at a
   * film second.
   * When the displayed palm lies more than `CONTACT`
   * from the line's surface.
   */
  export function prepareVerify(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    name: string,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    grip: HumanRideHands.IMaterialGrip,
    t: number,
  ) => void {
    const wrist: AutoMovieHumanoidBone =
      side === "left" ? "leftHand" : "rightHand";
    const bone: number =
      side === "left"
        ? AutoMovieEngineBoneIndex.leftHand
        : AutoMovieEngineBoneIndex.rightHand;
    const requested: readonly AutoMovieHumanoidBone[] = [wrist];
    const palm: IAutoMovieVector3 = HumanHand.prepareOffset(
      body,
      side,
      "palm",
    )().point;
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body, requested);
    const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      requested,
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      grip: HumanRideHands.IMaterialGrip,
      t: number,
    ): void => {
      const pose: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        resolve(posture);
      const actual: IAutoMovieResolvedBone = posed(pose.pose)[bone]!;
      const effector: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        actual.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(actual.worldRotation, palm),
      );
      const skin: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        grip.point,
        grip.normal,
        grip.radius ?? 0,
      );
      const distance: number = AutoMovieEngineVector3.distance(effector, skin);
      if (distance > CONTACT)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "lineReach",
          value: distance,
          feasible: { kind: "range", minimum: 0, maximum: CONTACT, unit: "m" },
          reason: `the displayed ${side} hand misses ${name} by ${distance} m at film second ${t}`,
          fix: "Lay the line's held run within the handler's reach from the circle's centre.",
        });
    };
  }

  /*
   * The two feet.
   */
  const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

  /*
   * One foot's plant window, shares of the action.
   */
  function plant(
    side: AutoMovieHumanSide,
    start: number,
    end: number,
  ): IAutoMovieMotionHumanContactWindow {
    return {
      part: `${side}Foot`,
      kind: "plant",
      start,
      end: Math.max(start, end),
      support: { kind: "ground" },
    };
  }
}

/*
 * Up.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * The displayed line hand's largest distance from the line while fully held,
 * metres: the rider attachment contract's 10 mm budget.
 */
const CONTACT: number = 0.01;

/*
 * The whip hand's place and aim, provisional: at the hips' height, a little
 * forward and out to its side, the shaft turned toward a circling horse's
 * quarters and below level (a lunging handler holds the whip low behind the
 * horse, the line and whip framing it).
 */
const WHIP: IWhip = {
  forward: 0.3,
  out: 0.35,
  height: 1,
  turn: 45,
  down: 20,
};

/*
 * The whip hand's place and aim.
 */
interface IWhip {
  /*
   * Forward of the hips, a share of the hip height.
   */
  forward: number;

  /*
   * Out to the whip's side, a share of the hip height.
   */
  out: number;

  /*
   * Above the floor, a share of the hip height.
   */
  height: number;

  /*
   * The shaft's turn from the bearing toward the whip's side, degrees.
   */
  turn: number;

  /*
   * The shaft's pitch below level, degrees.
   */
  down: number;
}
