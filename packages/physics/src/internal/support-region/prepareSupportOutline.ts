import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISupportOutline } from "./ISupportOutline";
import type { ISupportRegionProps } from "./ISupportRegionProps";
import type { IUnbalancedSupport } from "./IUnbalancedSupport";
import { prepareSupportProjection } from "./prepareSupportProjection";

/**
 * Read the edges and corners of a support region without its contact forces.
 *
 * The reader takes a total force in newtons with positive y and a twist in
 * newton metres along it. An impossible load gives the same separating plane
 * and load bound as the full region.
 */
export function prepareSupportOutline(
  props: ISupportRegionProps,
): (force: IAutoMovieVector3, twist?: number) => ISupportOutline | IUnbalancedSupport {
  return prepareSupportProjection<ISupportOutline>(
    props,
    ({ sides, corners }, middle, push) => ({
      success: true,
      edges: sides.map(({ x, z, offset }) => {
        const normal: IAutoMovieVector3 = { x, y: -(x * push.x + z * push.z), z };
        return { normal, offset: offset + AutoMovieGeometryVector3.dot(normal, middle) };
      }),
      corners: corners.map(({ x, z }) => ({
        point: { x: middle.x + x, y: middle.y, z: middle.z + z },
      })),
    }),
  );
}
