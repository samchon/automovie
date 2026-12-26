import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";

/**
 * Compute the circular cross-section radius `r = √(width * thickness / π)`
 * enclosing the same area as a rectangular cord cross-section.
 *
 * Returns `0` when `width` or `thickness` is non-positive or non-finite.
 */
export function rectangularEquivalentRadius(
  props: AutoMoviePhysicsCordMechanics.IRectangularSectionProps,
): number {
  const { width, thickness } = props;
  if (
    !(width > 0) ||
    !Number.isFinite(width) ||
    !(thickness > 0) ||
    !Number.isFinite(thickness)
  )
    return 0;
  return Math.sqrt((width * thickness) / Math.PI);
}
