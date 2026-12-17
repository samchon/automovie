import {
  AutoMovieCoreHumanoidSurfaceRays,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanRideHandsHandle } from "./IHumanRideHandsHandle";
import { measureRidePalmDepth } from "./measureRidePalmDepth";

/*
 * The ride's handles' palm depths (`measureRidePalmDepth`).
 */
/**
 * Measure, once, the palm depth of every holding hand whose handle is a round
 * riding handle on a working seat and declares no depth of its own.
 * Parameter body: The body.
 * Parameter handles: The ride's handles by hand.
 * Parameter holding: The hands that hold.
 * Parameter workingSeat: Whether the rider works fixed or sliding handles.
 * Parameter prop: Rest geometry for measuring a declared bar when available.
 * Returns: The depth of each hand that needs one, which the caller sets on
 * its handle.
 */
export function measureRidePalmDepthHandles(
  body: IAutoMovieMotionHumanBody,
  handles: Partial<Record<AutoMovieHumanSide, IHumanRideHandsHandle>>,
  holding: readonly AutoMovieHumanSide[],
  workingSeat: boolean,
  prop?: IAutoMovieMotionHumanProp,
): Partial<Record<AutoMovieHumanSide, number>> {
  const rounded: AutoMovieHumanSide[] = holding.filter(
    (side: AutoMovieHumanSide): boolean => {
      const held: IHumanRideHandsHandle = (
        side === "left" ? handles.left : handles.right
      )!;
      const a: IAutoMovieAffordance | undefined = held.affordance;
      return (
        workingSeat &&
        held.palmDepth === undefined &&
        a?.kind === "handle" &&
        a.rides !== undefined &&
        a.symmetry === "round" &&
        a.aperture !== undefined
      );
    },
  );
  if (rounded.length === 0) return {};
  const surfaces: AutoMovieCoreHumanoidSurfaceRays.ITools =
    AutoMovieCoreHumanoidSurfaceRays.prepareTools(body.skeleton, body.profile);
  // The hands listed are distinct, so each depth is measured once.
  const depths: Partial<Record<AutoMovieHumanSide, number>> = {};
  for (const side of rounded) {
    const depth: number = measureRidePalmDepth(
      body,
      side,
      surfaces,
      capsule(handles[side]!.affordance!, prop),
      handles[side]!.cross,
    );
    if (side === "left") depths.left = depth;
    else depths.right = depth;
  }
  return depths;
}

/** A handle can be offset along a longer shaft. Only a centred capsule
 * aligned with the declared handle has the same span for either grasp side. */
function capsule(
  site: IAutoMovieAffordance,
  prop: IAutoMovieMotionHumanProp | undefined,
): IAutoMoviePhysicalShapeCapsule | undefined {
  const parts = prop?.affordances?.find(
    (entry) => entry.id === site.rides,
  )?.parts;
  if (parts === undefined || prop?.shapes === undefined) return undefined;
  const centre: IAutoMovieVector3 = site.frame.translation;
  const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    site.frame.rotation,
    { x: 1, y: 0, z: 0 },
  );
  const rounding: number = Number.EPSILON *
    Math.max(1, AutoMovieCoreVector3.length(centre));
  for (const shape of prop.shapes) {
    if (shape.kind !== "capsule" || !parts.includes(shape.id) ||
        shape.radius * 2 !== site.aperture ||
        AutoMovieCoreVector3.distance(centre, shape.transform.position) > rounding)
      continue;
    const along: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      shape.transform.rotation,
      { x: 0, y: 1, z: 0 },
    );
    if (
      AutoMovieCoreVector3.length(AutoMovieCoreVector3.cross(axis, along)) * shape.halfLength <=
      rounding
    )
      return shape;
  }
  return undefined;
}
