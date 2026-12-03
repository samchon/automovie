import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";

/*
 * Rank actual hand frames by the straight-wrist arm's length residual. The
 * canonical grip offset, forearm line and measured segment lengths are read
 * once for the returned closure, while each candidate frame and shoulder is
 * read anew. This is a coarse rank; StrikingRoll still fits the preferred
 * frames.
 * Parameter body: The unchanged canonical body.
 * Parameter side: The holding side.
 * Returns: A synchronous candidate rank in metres for a world frame and
 * shoulder.
 */
export function StrikingStrain(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  shoulder: IAutoMovieVector3,
) => number {
  const grip: IAutoMovieVector3 = HumanHand.prepareOffset(
    body,
    side,
    "grip",
  )().point;

  // The forearm's line in the hand's rest frame: the fingers point away
  // from the body's midline along the hand bone's x axis.
  const fingers: IAutoMovieVector3 = {
    x: side === "left" ? 1 : -1,
    y: 0,
    z: 0,
  };
  const forearm: number = body.measure.forearm;
  const upperArm: number = body.measure.upperArm;
  return StrikingStrain.prepareOf({ grip, fingers, forearm, upperArm });
}

/*
 * How far a hand frame strains the arm.
 */
export namespace StrikingStrain {
  /*
   * The arm a hand frame is read against.
   */
  export interface IArm {
    /*
     * The grip's offset in the hand's frame, metres.
     */
    grip: IAutoMovieVector3;

    /*
     * The fingers' direction in the hand's frame.
     */
    fingers: IAutoMovieVector3;

    /*
     * The forearm, metres.
     */
    forearm: number;

    /*
     * The upper arm, metres.
     */
    upperArm: number;
  }

  /*
   * The strain of a hand frame: the elbow lies a forearm back along the fingers
   * from the wrist, the wrist the grip's offset back from the held point, and
   * the strain is how far that elbow misses the shoulder by an upper arm.
   * Parameter arm: The grip, the fingers and the arm's lengths.
   * Returns: The strain of a frame, the held point and the hand's attitude, and
   * a shoulder, world metres: metres, 0 for a reachable frame.
   */
  export function prepareOf(
    arm: IArm,
  ): (
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    shoulder: IAutoMovieVector3,
  ) => number {
    return (
      frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
      shoulder: IAutoMovieVector3,
    ): number => {
      const elbow: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.subtract(
          frame.point,
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, arm.grip),
        ),
        AutoMovieEngineVector3.scale(
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, arm.fingers),
          arm.forearm,
        ),
      );
      return Math.abs(
        AutoMovieEngineVector3.distance(elbow, shoulder) - arm.upperArm,
      );
    };
  }
}
