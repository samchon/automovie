import type { ISupportRegionProps } from "./ISupportRegionProps";
import { prepareSupportProjection } from "./prepareSupportProjection";

/**
 * Prepare where the line of a force may run so that contacts give it.
 *
 * The contacts push within round friction cones, which are not replaced by
 * pyramids. A body of mass `m` with a constant spin asks them for one force
 * `R = m (acceleration - gravity)` along a line through its mass centre, so its
 * balance depends on that line alone. Along a vertical force the region is one
 * level area for every height. Otherwise it leans with `R`, and for contacts that
 * are not in one plane it also changes its shape with the direction.
 *
 * The y axis is any one along which the force has a part above 0. The caller turns
 * its world until that holds, so no direction is up here.
 *
 * A body whose spin changes asks for a moment too. Its part square to the force only
 * moves the line of the force, so the caller asks about the moved line. What is left is
 * a twist about that line.
 *
 * @returns A reader of the force that the contacts give together, newtons, whose part along y
 *   is above 0, and of the twist that they give about its line, newton metres.
 */
export function prepareSupportRegion(
  props: ISupportRegionProps,
) {
  return prepareSupportProjection(props);
}
