import { AutoMovieEngineHumanoidSurfaceRays } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type { IHumanRideHandsHandle } from "./IHumanRideHandsHandle";
import { measureRidePalmDepth } from "./measureRidePalmDepth";

/*
 * The ride's handles' palm depths (`measureRidePalmDepth`).
 */
/**
 * Measure, once, the palm depth of every holding hand whose handle is a round
 * riding handle on a fixed seat and declares no depth of its own.
 * Parameter body: The body.
 * Parameter handles: The ride's handles by hand.
 * Parameter holding: The hands that hold.
 * Parameter fixedSeat: Whether the rider sits a fixed seat.
 * Returns: The depth of each hand that needs one, which the caller sets on
 * its handle.
 */
export function measureRidePalmDepthHandles(
  body: IAutoMovieMotionHumanBody,
  handles: Partial<Record<AutoMovieHumanSide, IHumanRideHandsHandle>>,
  holding: readonly AutoMovieHumanSide[],
  fixedSeat: boolean,
): Partial<Record<AutoMovieHumanSide, number>> {
  const rounded: AutoMovieHumanSide[] = holding.filter(
    (side: AutoMovieHumanSide): boolean => {
      const held: IHumanRideHandsHandle = (
        side === "left" ? handles.left : handles.right
      )!;
      const a: IAutoMovieAffordance | undefined = held.affordance;
      return (
        fixedSeat &&
        held.palmDepth === undefined &&
        a?.kind === "handle" &&
        a.rides !== undefined &&
        a.symmetry === "round" &&
        a.aperture !== undefined
      );
    },
  );
  if (rounded.length === 0) return {};
  const surfaces: AutoMovieEngineHumanoidSurfaceRays.ITools =
    AutoMovieEngineHumanoidSurfaceRays.prepareTools(
      body.skeleton,
      body.profile,
    );
  // The hands listed are distinct, so each depth is measured once.
  const depths: Partial<Record<AutoMovieHumanSide, number>> = {};
  for (const side of rounded) {
    const depth: number = measureRidePalmDepth(body, side, surfaces);
    if (side === "left") depths.left = depth;
    else depths.right = depth;
  }
  return depths;
}
