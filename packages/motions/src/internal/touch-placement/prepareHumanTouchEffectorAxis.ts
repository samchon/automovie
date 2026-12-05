import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanTouchEffectorAxis,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A hand axis at rest, in the hand's rest frame: the rig rests in a T pose
 * with the palms down, so the fingers point out to the hand's side, the palm
 * faces down and the thumb points forward. The grasp axis is the thumb's
 * leaned `GRASP` degrees toward the fingers.
 * Parameter side: The hand.
 * Returns: The reader of the unit vector of an axis.
 */
export function prepareHumanTouchEffectorAxis(
  side: AutoMovieHumanSide,
): (axis: AutoMovieMotionHumanTouchEffectorAxis) => IAutoMovieVector3 {
  const fingers: number = side === "left" ? 1 : -1;
  const lean: number = (GRASP * Math.PI) / 180;
  return (axis: AutoMovieMotionHumanTouchEffectorAxis): IAutoMovieVector3 => {
    const sign: number = axis.startsWith("-") ? -1 : 1;
    const name: string = axis.replace("-", "");
    const v: IAutoMovieVector3 =
      name === "fingers"
        ? { x: fingers, y: 0, z: 0 }
        : name === "palm"
          ? { x: 0, y: -1, z: 0 }
          : name === "thumb"
            ? { x: 0, y: 0, z: 1 }
            : { x: fingers * Math.sin(lean), y: 0, z: Math.cos(lean) };
    return AutoMovieEngineVector3.scale(v, sign);
  };
}

/**
 * How far a held cylinder's axis leans from the thumb's toward the fingers,
 * degrees (provisional).
 */
const GRASP: number = 20;
