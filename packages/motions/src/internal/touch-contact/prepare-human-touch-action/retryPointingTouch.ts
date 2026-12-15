import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { touchLegAlternatives } from "./touchLegAlternatives";

/**
 * Aim the wrist toward its own side when a straight fingertip crowds the
 * body. The facing site's +X is the performer's right (+Y outward crossed
 * with +Z palm down). The wrist trails the fingertip along the rotated +Y.
 *
 * Inscribe a cone in the outer half of the usable band. The nearest
 * slope is its midpoint and the farthest fits the knuckle estimate below.
 * Rotate only the hand. Reach rotates its approach by the offset, so the
 * inverse rotation here keeps the original withdrawal along the normal.
 */
export function retryPointingTouch<T>(
  side: AutoMovieHumanSide,
  goal: IAutoMovieMotionHumanEffectorGoal,
  legs: ReturnType<typeof touchLegAlternatives>,
  retry: (
    label: string,
    directed: IAutoMovieMotionHumanEffectorGoal,
    path?: (typeof legs)[number],
  ) => T | undefined,
  pole?: IAutoMovieVector3,
  hand?: { lead: number; breadth: number },
): T | undefined {
  const cone: typeof goal.freedom = goal.freedom;
  if (cone?.type !== "cone" || cone.from >= cone.to || goal.offset !== undefined)
    return undefined;
  // The free axial turn can put a folded knuckle toward the surface.
  // At inclination a, the index's lead projects as lead*cos(a), while
  // the knuckle line can approach by breadth*sin(a). Use only the lead
  // to the distal joint, leaving the last phalanx for the curl. This is
  // a seed for the normal collision and sweep checks, never an admission.
  const limit: number = hand && hand.lead > 0 && hand.breadth > 0
    ? Math.atan2(hand.lead, hand.breadth) * 180 / Math.PI
    : cone.to;
  const upper: number = limit > cone.from ? Math.min(cone.to, limit) : cone.to;
  const radius: number = (upper - cone.from) / 4;
  // The elbow is usually below the tip. Turning solely across the site
  // can require more wrist deviation than the joint admits. The shortest
  // swing toward the elbow turns around +Y cross the target-local pole.
  // Keep the lateral direction if the pole is absent or across the body.
  const sign: number = side === "right" ? 1 : -1;
  const axis: IAutoMovieVector3 = pole !== undefined && sign * pole.x > 0
    ? AutoMovieCoreVector3.normalize({ x: pole.z, y: 0, z: -pole.x })
    : { x: 0, y: 0, z: -sign };
  const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle(
    axis,
  )(upper - radius);
  const directed: IAutoMovieMotionHumanEffectorGoal = {
    ...goal,
    offset: { position: { x: 0, y: 0, z: 0 }, rotation },
    approach: AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(rotation),
      { x: 0, y: -1, z: 0 },
    ),
    freedom: { ...cone, from: 0, to: radius },
  };
  // A longer normal leg draws the wrist closer to the trunk. Try the
  // shortest active legs together first. The full cone still owns mixed
  // lengths and alternate elbows, so don't multiply those trials again.
  const shortest: (typeof legs)[number] | undefined = legs.at(-1);
  if (shortest !== undefined) {
    const result: T | undefined = retry(
      "outward wrist with " + shortest.label,
      directed,
      shortest,
    );
    if (result !== undefined) return result;
  }
  return retry("outward wrist", directed);
}
