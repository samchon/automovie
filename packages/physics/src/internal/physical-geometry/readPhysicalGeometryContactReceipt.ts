import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapePairContact,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import { contactMidpoint } from "./contactMidpoint";
import { withinPhysicalBounds } from "./withinPhysicalBounds";

/**
 * Read one geometric receipt after the bounds admit the pair.
 *
 * The native witness provider decides admission from the directed gap.
 * The receipt keeps the nearest separation and the original midpoint.
 */
export function readPhysicalGeometryContactReceipt(
  a: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose">,
  b: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose">,
  t: number,
  prediction: number,
  boundsA: IAutoMoviePhysicalShapeBounds.IResult,
  boundsB: IAutoMoviePhysicalShapeBounds.IResult,
  witness: () => IAutoMoviePhysicalShapePairContact | null,
): IAutoMovieContactReceipt | null {
  if (!withinPhysicalBounds(boundsA, boundsB, prediction)) return null;
  const measured = witness();
  if (!measured || measured.distance > prediction) return null;
  return {
    id: `geometry:${a.body}/${a.link}/${a.shape.id}:${b.body}/${b.link}/${b.shape.id}:${t}`,
    source: "geometric",
    start: t,
    end: t,
    a: {
      body: a.body,
      link: a.link,
      shape: a.shape.id,
      material: a.shape.material,
    },
    b: {
      body: b.body,
      link: b.link,
      shape: b.shape.id,
      material: b.shape.material,
    },
    point: contactMidpoint(measured),
    normal: measured.normal,
    impulse: null,
    separation: measured.distance,
    compression: Math.max(0, -measured.distance),
  };
}
