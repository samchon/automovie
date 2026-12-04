import { test_engine_physics_shape_pair_contact_depth as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_shape_pair_contact_depth.test";

/**
 * Prepared queries measure exact round-shape contacts and signed gaps.
 *
 * Scenarios:
 *
 * 1. A 0.05 m sphere whose centre lies 0.022 m from the centre of a 0.1 m sphere: the distance
 *    is the centres' gap less both radii, the normal runs between the centres,
 *    and each witness lies on its own surface along it.
 * 2. A 0.05 m sphere whose centre lies inside a turned 0.2 x 0.3 x 0.4 m box: the
 *    depth is the radius plus the centre's distance to the nearest face, the
 *    normal is that face's, and the sphere's witness lies one radius from its
 *    centre along it.
 * 3. The same spheres at centre separations 0.125 m, 0.15 m and 0.175 m
 *    overlap, touch and separate along X. The ordered witnesses stay on X.
 */
export function test_engine_physics_shape_pair_contact_depth(): void {
  verify();
}
