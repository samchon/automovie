import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IImpactBody } from "./IImpactBody";
import type { IMassCentre } from "./IMassCentre";

/**
 * Read the common mass of a body without free joints, with the pushes collected so far.
 *
 * @param origin The common point of moments of the body, metres.
 */
export function readMassCentre(
  { source: { links }, change }: IImpactBody,
  origin: Vector,
): IMassCentre {
  const mass: number = links.reduce((sum, link) => sum + (link.mass ?? 0), 0);
  let centre: Vector = V.create();
  let linear: Vector = V.create();
  for (const link of links) {
    const share: number = (link.mass ?? 0) / mass;
    const spin: Vector = V.scale(link.angular, Math3.radians(1));
    centre = V.addScaled(centre, link.centre, share);
    linear =
      V.addScaled(linear, V.add(link.linear, V.cross(spin, V.subtract(link.centre, link.origin))), share);
  }
  const turned: Vector = V.create(change[0], change[1], change[2]);
  const moved: Vector = V.create(change[3], change[4], change[5]);
  return {
    mass,
    centre,
    linear: V.add(
      linear,
      V.add(moved, V.cross(turned, V.subtract(centre, origin))),
    ),
    angular: V.add(V.scale(links[0].angular, Math3.radians(1)), turned),
  };
}
