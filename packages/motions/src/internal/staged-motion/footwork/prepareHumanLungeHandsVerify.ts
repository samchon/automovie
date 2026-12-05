import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import type { HumanRideHands, IHumanRideHandsMaterialGrip } from "../../rider-placement/riding/HumanRideHands";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";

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
export function prepareHumanLungeHandsVerify(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  name: string,
): (
  posture: IAutoMovieMotionHumanPosture,
  grip: IHumanRideHandsMaterialGrip,
  t: number,
) => void {
  const wrist: AutoMovieHumanoidBone =
    side === "left" ? "leftHand" : "rightHand";
  const bone: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
  const requested: readonly AutoMovieHumanoidBone[] = [wrist];
  const palm: IAutoMovieVector3 = humanHandPrepareOffset(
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
    grip: IHumanRideHandsMaterialGrip,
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
 * The displayed line hand's largest distance from the line while fully held,
 * metres: the rider attachment contract's 10 mm budget.
 */
const CONTACT: number = 0.01;
