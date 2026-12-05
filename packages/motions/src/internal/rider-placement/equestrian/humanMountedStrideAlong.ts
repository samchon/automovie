import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IHumanRideHandsMaterialGrip } from "../riding/IHumanRideHandsMaterialGrip";

/**
 * A held grip moved along its own axis by a distance: toward what it leads
 * for a positive one, the hand taking a rein shorter.
 * Parameter grip: The grip where the carrier has it.
 * Parameter metres: How far along the axis.
 * Returns: The moved grip.
 */
export function humanMountedStrideAlong(
  grip: IHumanRideHandsMaterialGrip,
  metres: number,
): IHumanRideHandsMaterialGrip {
  if (grip.axis === undefined || metres === 0) return grip;
  return {
    ...grip,
    point: AutoMovieEngineVector3.add(
      grip.point,
      AutoMovieEngineVector3.scale(grip.axis, metres),
    ),
  };
}
