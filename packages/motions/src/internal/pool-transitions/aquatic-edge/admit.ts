import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IHumanMaterialContactFace } from "../../material-contact/geometry/IHumanMaterialContactFace";
import { prepareHumanMaterialContactPoint } from "../../material-contact/geometry/prepareHumanMaterialContactPoint";

import type { IEdge as IAquaticEdgeEdge } from "./IEdge";

/*
 * A pool edge as the exits read it: the lip, where the deck meets the wall
 * face, and the edge's own directions, out over the water and along the wall.
 * The named support must declare an `edge` contact; the edge prop's frame puts
 * the water toward its `+Z` (`createPoolEdge`).
 */

/**
 * Refuse an expected receiving footprint outside the named material.
 */
export function admit(
  edge: IAquaticEdgeEdge,
  face: IHumanMaterialContactFace,
  points: readonly IAutoMovieVector3[],
  part: string,
): void {
  const contact: ReturnType<typeof prepareHumanMaterialContactPoint> =
    prepareHumanMaterialContactPoint(face);
  if (
    points.some(
      (point: IAutoMovieVector3): boolean => contact(point) === undefined,
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "support",
      value: edge.id,
      reason: `the ${part} projects outside the receiving pool deck`,
      fix: "use a wider or deeper deck at the named pool edge",
    });
}
