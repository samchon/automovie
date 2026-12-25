import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";

/**
 * Compute the in-plane flexural rigidity `bend * (width / thickness)²` of a
 * homogeneous rectangular cross-section from its out-of-plane flexural
 * rigidity `bend` about the flat face.
 *
 * For a uniform rectangle of width `w` and thickness `t`, the second moment of
 * area scales as `I_in / I_out = (t w³ / 12) / (w t³ / 12) = (w / t)²`.
 * Returns `0` when `bend`, `width`, or `thickness` is non-positive or
 * non-finite.
 *
 * @reference Beer, Johnston, DeWolf and Mazurek, Mechanics of Materials, 7th
 *   ed., McGraw-Hill: second moments of area of a rectangular cross-section.
 */
export function rectangularInPlaneBending(
  props: AutoMoviePhysicsCordMechanics.IInPlaneBendingProps,
): number {
  const { bend, width, thickness } = props;
  if (
    !(bend > 0) ||
    !Number.isFinite(bend) ||
    !(width > 0) ||
    !Number.isFinite(width) ||
    !(thickness > 0) ||
    !Number.isFinite(thickness)
  )
    return 0;
  const ratio: number = width / thickness;
  return bend * ratio * ratio;
}
