import {
  AutoMovieCorePhysics,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

/** Measure the occupied extent on one side of a rigid site plane. */
export function custodySiteExtent(
  model: IAutoMovieMotionHumanProp,
  site: IAutoMovieTransform,
  side: "below" | "above",
): number {
  const inSite: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.inverse(
    {
      position: site.translation,
      rotation: site.rotation,
    },
  );
  let extent: number = 0;
  for (const shape of model.shapes ?? []) {
    const bounds = AutoMovieCorePhysics.preparePhysicalShapeBounds(shape)(
      inSite,
    );
    extent = Math.max(extent, side === "below" ? -bounds.min.y : bounds.max.y);
  }
  return extent;
}
