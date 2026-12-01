import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { AquaticPosture } from "./AquaticPosture";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";

/*
 * An artistic base's support: its palm offered under a flyer's foot, and the
 * turn of a limb onto or off a supporting palm or sole.
 */
export namespace AquaticTeamBase {
  /*
   * The shared upward direction of the figure's hand and sole frames.
   */
  export const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

  /*
   * Prepare the base swimmer's independent palm offer.
   * Parameter context: The base performer and selected supporting side.
   * Parameter water: The common world water surface, metres.
   * Parameter peak: The timed figure apex, in action seconds.
   * Parameter apex: The base's own figure key at the apex.
   * Returns: A pose writer for the supporting part of the figure.
   */
  export function prepare(
    context: AquaticPosture.Context,
    water: number,
    peak: number,
    apex: IAutoMovieMotionHumanPosture,
  ): (
    shaped: IAutoMovieMotionHumanPosture,
    seconds: number,
    weight: number,
    immersion: number,
  ) => IAutoMovieMotionHumanPosture {
    const { body, entry, params }: AquaticPosture.Context = context;
    const sides: readonly AutoMovieHumanSide[] =
      params.side === undefined ? ["left", "right"] : [params.side];
    const markers: ReturnType<typeof AquaticPosture.markers> =
      AquaticPosture.markers(
        body,
        sides.flatMap((side: AutoMovieHumanSide): AutoMovieHumanoidBone[] => [
          `${side}Hand`,
          `${side}LowerArm`,
        ]),
      );
    const frame: IAutoMovieMotionHumanFrame = {
      origin: entry.posture.root,
      yaw: entry.posture.yaw,
    };
    const fingers: IAutoMovieVector3 = humanFrameForward(frame.yaw);
    // The palm is offered ahead of the base's own shoulder at the figure's
    // apex, at the apex depth, a little outside it, and as far ahead as an
    // arm extended to `EXTENSION` of its length reaches there.
    const shoulders: ReturnType<ReturnType<typeof AquaticPosture.markers>> =
      AquaticPosture.markers(
        body,
        sides.map(
          (side: AutoMovieHumanSide): AutoMovieHumanoidBone =>
            `${side}UpperArm`,
        ),
      )(apex);
    const arm: number = body.measure.upperArm + body.measure.forearm;
    function offer(side: AutoMovieHumanSide): IAutoMovieVector3 {
      const shoulder: IAutoMovieVector3 =
        shoulders[
          side === "left"
            ? AutoMovieEngineBoneIndex.leftUpperArm
            : AutoMovieEngineBoneIndex.rightUpperArm
        ]!.worldPosition;
      const out: number = OUTSIDE * body.measure.shoulderHalfWidth;
      const up: number = water - body.measure.stature * DEPTH - shoulder.y;
      const ahead: number = Math.sqrt(
        Math.max(0, (EXTENSION * arm) ** 2 - up ** 2 - out ** 2),
      );
      return AutoMovieEngineVector3.add(
        shoulder,
        humanFramePoint(
          { origin: { x: 0, y: 0, z: 0 }, yaw: frame.yaw },
          { x: (side === "left" ? 1 : -1) * out, y: 0, z: ahead },
        ),
      );
    }
    // Preserve the palm's set position. If the shoulder stays too high, the
    // arm reaches almost straight down and its wrist cannot offer a level palm.
    // Give the forearm room to turn by bringing the shoulder within one upper
    // arm length of the palm's apex depth.
    const shoulderDrop: number = Math.max(
      0,
      ...sides.map(
        (side: AutoMovieHumanSide): number =>
          shoulders[
            AutoMovieEngineBoneIndex[
              side === "left" ? "leftUpperArm" : "rightUpperArm"
            ]
          ]!.worldPosition.y -
          (water - body.measure.stature * DEPTH + body.measure.upperArm),
      ),
    );
    const palms: readonly IPalmOffer[] = sides.map(
      (side: AutoMovieHumanSide): IPalmOffer => {
        const contact: IAutoMovieVector3 = HumanHand.offset(
          body,
          side,
          "palm",
        ).point;
        const rotation: IAutoMovieQuaternion = HumanHand.rotation(side, {
          fingers,
          palm: UP,
        });
        return {
          side,
          hand:
            side === "left"
              ? AutoMovieEngineBoneIndex.leftHand
              : AutoMovieEngineBoneIndex.rightHand,
          lower:
            side === "left"
              ? AutoMovieEngineBoneIndex.leftLowerArm
              : AutoMovieEngineBoneIndex.rightLowerArm,
          at: offer(side),
          transfer: prepareTransfer(contact, rotation),
          // The elbow bends out, down and back of the offered palm.
          elbow: humanFramePoint(
            { origin: { x: 0, y: 0, z: 0 }, yaw: frame.yaw },
            {
              x: (side === "left" ? 1 : -1) * ELBOW_OUT * body.measure.stature,
              y: -ELBOW_DOWN * body.measure.stature,
              z: -ELBOW_BACK * body.measure.stature,
            },
          ),
        };
      },
    );
    return (
      shaped: IAutoMovieMotionHumanPosture,
      t: number,
      weight: number,
      immersion: number,
    ): IAutoMovieMotionHumanPosture => {
      const lowered: IAutoMovieMotionHumanPosture = AquaticPosture.translate(
        shaped,
        {
          ...shaped.root,
          y: shaped.root.y - shoulderDrop * immersion,
        },
      );
      const bones: ReturnType<typeof markers> = markers(lowered);
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...shaped.limbs };

      // The base's palm rises slightly but stays submerged at the figure apex.
      const near: number = AutoMovieEngineMotionSampling.minimumJerkShare(
        Math.max(0, 1 - Math.abs(t - peak) / 0.36),
      );
      const y: number =
        water - body.measure.stature * (DEPTH + RISE * (1 - near));
      for (const { side, hand, lower, at, transfer, elbow: offset } of palms) {
        // The elbow bends out, down and back of the offered palm, not toward
        // wherever the figure key holds the sculling arm.
        const palm: IAutoMovieVector3 = { x: at.x, y, z: at.z };
        const elbow: IAutoMovieVector3 = bones[lower]!.worldPosition;
        const goal: IAutoMovieHumanLimbGoal = {
          ...transfer(bones[hand]!, elbow, palm, weight),
          bend: AutoMovieEngineVector3.lerp(
            elbow,
            AutoMovieEngineVector3.add(palm, offset),
            weight,
          ),
        };
        if (side === "left") limbs.leftArm = goal;
        else limbs.rightArm = goal;
      }
      return { ...lowered, limbs };
    };
  }

  /*
   * Turn a limb around the actual palm or sole point as it takes or leaves
   * support.
   */
  export function prepareTransfer(
    contact: IAutoMovieVector3,
    facing: IAutoMovieQuaternion,
  ): (
    end: IAutoMovieResolvedBone,
    bend: IAutoMovieVector3,
    target: IAutoMovieVector3,
    weight: number,
  ) => IAutoMovieHumanLimbGoal {
    return (
      end: IAutoMovieResolvedBone,
      bend: IAutoMovieVector3,
      target: IAutoMovieVector3,
      weight: number,
    ): IAutoMovieHumanLimbGoal => {
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.slerp(
        end.worldRotation,
        facing,
        weight,
      );
      const original: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        end.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(end.worldRotation, contact),
      );
      return {
        point: AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.lerp(original, target, weight),
          AutoMovieEngineQuaternion.rotateVector(rotation, contact),
        ),
        bend,
        rotation,
        contact,
      };
    };
  }
}

/*
 * The offered palm's depth below the surface at the apex, and how much deeper
 * it waits before it, over stature: provisional, submerged under the flyer's
 * foot.
 */
const DEPTH: number = 0.235;

const RISE: number = 0.04;
/*
 * The offered palm outside the shoulder, over the shoulder's half-width, and
 * the share of the arm's length it extends to: provisional, a pressing arm
 * short of straight.
 */
const OUTSIDE: number = 0.25;

const EXTENSION: number = 0.95;
/*
 * A supporting base's elbow out from, below and behind its offered palm, over
 * stature: provisional, a forearm's length behind it and nearly level, so the
 * forearm lies flat and the palm faces up by supination alone.
 */
const ELBOW_OUT: number = 0.08;
const ELBOW_DOWN: number = 0.03;

const ELBOW_BACK: number = 0.13;

/*
 * Fixed plan-time placement and pose offer of one supporting hand.
 */
interface IPalmOffer {
  /*
   * The supporting hand's anatomical side.
   */
  side: AutoMovieHumanSide;

  /*
   * The index of its hand bone.
   */
  hand: number;

  /*
   * The index of its lower arm bone.
   */
  lower: number;

  /*
   * Its horizontal set position on the beat, world metres.
   */
  at: IAutoMovieVector3;

  /*
   * Its turn onto the offered palm, by the palm's offset and facing.
   */
  transfer: ReturnType<typeof AquaticTeamBase.prepareTransfer>;

  /*
   * The offset of its elbow's bend from the offered palm, world metres.
   */
  elbow: IAutoMovieVector3;
}
