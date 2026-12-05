import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The whip hand's grip: at the hips' side and front, its shaft aimed down
 * toward the quarters.
 * Parameter body: The body.
 * Parameter side: The whip hand.
 * Returns: The grip the hand closes on, by the stance, facing the horse.
 */
export function prepareHumanLungeHandsWhip(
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

/**
 * Up.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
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

/**
 * The whip hand's place and aim.
 */
interface IWhip {
  /**
   * Forward of the hips, a share of the hip height.
   */
  forward: number;

  /**
   * Out to the whip's side, a share of the hip height.
   */
  out: number;

  /**
   * Above the floor, a share of the hip height.
   */
  height: number;

  /**
   * The shaft's turn from the bearing toward the whip's side, degrees.
   */
  turn: number;

  /**
   * The shaft's pitch below level, degrees.
   */
  down: number;
}
