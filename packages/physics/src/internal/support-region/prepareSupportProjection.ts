import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ISupportOutline } from "./ISupportOutline";
import type { ISupportRegion } from "./ISupportRegion";
import type { ISupportRegionProps } from "./ISupportRegionProps";
import type { IUnbalancedSupport } from "./IUnbalancedSupport";
import { prepareSupportSearch } from "./prepareSupportSearch";
import { traceSupportRegion } from "./traceSupportRegion";

/**
 * Trace the same round cones for a boundary and for a proof of balance.
 * Only the proof needs a copy of the contact forces before the next pivot.
 */
export function prepareSupportProjection<T extends ISupportOutline = never>(
  { contacts, tolerance }: ISupportRegionProps,
  outline?: (
    trace: ReturnType<typeof traceSupportRegion>,
    middle: Vector,
    push: Vector,
  ) => T,
) {
  const { middle, bearings, extent, limit, carry }: ReturnType<typeof prepareSupportSearch> = prepareSupportSearch(
    { contacts },
  );

  return (
    force: Vector,
    twist: number = 0,
  ): ISupportRegion | T | IUnbalancedSupport => {
    const weight: number = force.y;
    const carried: ReturnType<typeof carry> = carry(
      force,
      twist,
      outline === undefined,
    );
    if (!carried.success) return carried;
    const { push, reach } = carried;

    // Half the tolerance is for the sides, the other half for the excess of the searches.
    const trace: ReturnType<typeof traceSupportRegion> = traceSupportRegion(
      reach,
      extent,
      tolerance / 2,
    );

    if (outline) return outline(trace, middle, push);
    const { sides, corners, open } = trace;
    return {
      success: true,
      edges: sides.map(({ x, z, offset, proof }) => {
        const normal: Vector = { x, y: -(x * push.x + z * push.z), z };
        return {
          normal,
          offset: offset + V.dot(normal, middle),
          limit: limit(proof),
        };
      }),
      corners: corners.map(({ x, z, loads }) => ({
        point: { x: middle.x + x, y: middle.y, z: middle.z + z },
        forces: () =>
          bearings.map(({ normal, pull }, i) =>
            V.addScaled(
              {
                x: loads![3 * i]! * weight,
                y: loads![3 * i + 1]! * weight,
                z: loads![3 * i + 2]! * weight,
              },
              normal,
              -pull,
            ),
          ),
      })),
      open: open.map(({ x, z }) => ({ x, y: 0, z })),
      load: sides.reduce(
        (least, { proof }) =>
          proof.excess > 0
            ? Math.min(least, (tolerance / 2 / proof.excess) * weight)
            : least,
        Infinity,
      ),
    };
  };
}
