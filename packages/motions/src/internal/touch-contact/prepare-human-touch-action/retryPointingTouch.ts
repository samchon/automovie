import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { touchLegAlternatives } from "./touchLegAlternatives";

/**
 * Aim the wrist toward its own side when a straight fingertip crowds the
 * body. The facing site's +X is the performer's right (+Y outward crossed
 * with +Z palm down). The wrist trails the fingertip along the rotated +Y.
 *
 * Inscribe a cone in the outer half of the permitted band. The nearest
 * slope is its midpoint and the farthest is the original upper bound.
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
): T | undefined {
  const cone: typeof goal.freedom = goal.freedom;
  if (cone?.type !== "cone" || cone.from >= cone.to || goal.offset !== undefined)
    return undefined;
  const radius: number = (cone.to - cone.from) / 4;
  const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle(
    { x: 0, y: 0, z: side === "right" ? -1 : 1 },
  )(cone.to - radius);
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
