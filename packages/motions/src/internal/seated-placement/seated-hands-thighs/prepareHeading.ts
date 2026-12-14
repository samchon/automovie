import {
  AutoMovieCoreDefaultHumanoidRom,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAngleRange,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The fingers' direction for a palm laid on a surface: the surface's own
 * direction (along the thigh) where it lies within the wrist's deviation of the
 * arm's line laid into the surface, else that line turned by the deviation
 * toward it. The deviation is the side of the rig's wrist deviation range
 * (`AutoMovieCoreDefaultHumanoidRom`, the hand's abduction) the turn goes to: for a palm
 * laid down, fingers turned away from the body's midline turn toward the little
 * finger, ulnar deviation, the wider side of the range, and fingers turned
 * toward the midline radially, the narrower (the table's -30 and 20 degrees;
 * the American Academy of Orthopaedic Surgeons' norms, Greene and Heckman 1994,
 * give ulnar 30 and radial 20).
 * Parameter side: The hand.
 * Returns: From the thigh's direction, the arm's line, the surface's normal and
 * the lateral direction of the hand from the body, the fingers' direction.
 */
export function prepareHeading(
  side: AutoMovieHumanSide,
): (
  along: IAutoMovieVector3,
  reach: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  lateral: IAutoMovieVector3,
) => IAutoMovieVector3 {
  const range: IAutoMovieAngleRange = (
    side === "left"
      ? AutoMovieCoreDefaultHumanoidRom.leftHand!
      : AutoMovieCoreDefaultHumanoidRom.rightHand!
  ).abduction!;
  const wide: number = Math.max(Math.abs(range.min), Math.abs(range.max));
  const narrow: number = Math.min(Math.abs(range.min), Math.abs(range.max));
  return (
    along: IAutoMovieVector3,
    reach: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    lateral: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const laid: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      along,
      normal,
      -AutoMovieCoreVector3.dot(along, normal),
    );
    if (
      AutoMovieCoreVector3.length(reach) <= 1e-9 ||
      AutoMovieCoreVector3.length(laid) <= 1e-9
    )
      return along;
    const n: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(normal);
    const r: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(reach);
    const a: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(laid);
    const ulnar: boolean =
      AutoMovieCoreVector3.dot(
        AutoMovieCoreVector3.subtract(a, r),
        lateral,
      ) > 0;
    const deviation: number = ulnar ? wide : narrow;
    const turn: number =
      (Math.atan2(
        AutoMovieCoreVector3.dot(AutoMovieCoreVector3.cross(r, a), n),
        AutoMovieCoreVector3.dot(r, a),
      ) *
        180) /
      Math.PI;
    if (Math.abs(turn) <= deviation) return along;
    return AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.prepareAxisAngle(n)(Math.sign(turn) * deviation),
      r,
    );
  };
}
