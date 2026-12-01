import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHoldInfant,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HoldInfantCrookData } from "./HoldInfantCrookData";

/*
 * Prepare the cradling arm of a hold.
 * Parameter body: The body.
 * Parameter side: The holding arm.
 * Parameter hold: The hold.
 * Returns: The reader of the elbow and the wrist by the holding shoulder's
 * joint (world metres), the body's level forward (unit) and the level unit
 * toward the holding side.
 */
export function prepareHoldInfantCrook(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  hold: holdInfantCrook.Lying,
): (
  shoulder: IAutoMovieVector3,
  forward: IAutoMovieVector3,
  toward: IAutoMovieVector3,
) => holdInfantCrook.ICrook {
  const upper: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm;
  const lower: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftLowerArm
      : AutoMovieEngineBoneIndex.rightLowerArm;
  const wristBone: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
  function length(from: number, to: number): number {
    return AutoMovieEngineVector3.distance(body.rest[from]!, body.rest[to]!);
  }
  function radians(degrees: number): number {
    return (degrees * Math.PI) / 180;
  }
  const hangs: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    HoldInfantCrookData.UP,
    -Math.cos(radians(HoldInfantCrookData.FLEXION)),
  );
  const flexed: number = Math.sin(radians(HoldInfantCrookData.FLEXION));
  const arm: number = length(upper, lower);
  const turned: number = -Math.cos(radians(HoldInfantCrookData.ACROSS));
  const ahead: number = Math.sin(radians(HoldInfantCrookData.ACROSS));
  const along: number = Math.cos(radians(holdInfantCrook.RISE[hold]));
  const risen: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    HoldInfantCrookData.UP,
    -Math.sin(radians(holdInfantCrook.RISE[hold])),
  );
  const forearm: number = length(lower, wristBone);
  return (
    shoulder: IAutoMovieVector3,
    forward: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ): holdInfantCrook.ICrook => {
    const elbow: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      shoulder,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(
          hangs,
          AutoMovieEngineVector3.scale(forward, flexed),
        ),
        arm,
      ),
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(toward, turned),
      AutoMovieEngineVector3.scale(forward, ahead),
    );
    return {
      elbow,
      wrist: AutoMovieEngineVector3.add(
        elbow,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(across, along),
            risen,
          ),
          forearm,
        ),
      ),
    };
  };
}

/*
 * The arm an infant lies along in the cradle and the feed (`holdInfant`): the
 * upper arm hangs forward of the trunk, flexed `FLEXION` from hanging, and the
 * forearm runs across the front, turned `ACROSS` forward, rising from the wrist
 * to the elbow by the hold's `RISE`. The elbow and the wrist lie the arm's own
 * segment lengths from the shoulder, so a hold laid on them lies within the
 * arm's reach.
 */
export namespace holdInfantCrook {
  /*
   * A hold that lays the infant along the forearm.
   */
  export type Lying = Exclude<IAutoMovieMotionHumanHoldInfant.Hold, "shoulder">;

  /*
   * Where the cradling arm's elbow and wrist lie, world metres.
   */
  export interface ICrook {
    /*
     * The elbow, under the infant's nape.
     */
    elbow: IAutoMovieVector3;

    /*
     * The wrist of the hand under the infant's seat.
     */
    wrist: IAutoMovieVector3;
  }

  /*
   * How far the cradling forearm rises from the wrist to the elbow, degrees, so
   * the infant's head lies above its seat: slightly in the cradle, half sitting
   * for a feed so the milk runs down (provisional, the slopes 0.15 and 0.5).
   */
  export const RISE: Readonly<Record<Lying, number>> = {
    cradle: (Math.atan(0.15) * 180) / Math.PI,
    feed: (Math.atan(0.5) * 180) / Math.PI,
  };
}
