import { test_engine_geometry_composed_end as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_composed_end.test";

/**
 * `AutoMovieEngineConstructionComposedEnd.create` composes an end from its
 * children's sections: the forks lie at the sections' crossings, each child
 * keeps the lobes of its own curve, each seam plane through the forks holds the
 * bisector of the two children's axes, and all of them move with a child's size
 * and axis.
 *
 * Fixture (millimetres): the end plane z = 0 with the normal (0, 0, 1);
 * sections A, B, C in that order, circles of radius 9 about (-14, 0), (0, 0)
 * and (14, 0), read by the angle about their centres; axes A (-sin 0.2, 0, cos
 * 0.2), B (0, 0, 1), C (sin 0.2, 0, cos 0.2); 32 samples.
 *
 * Scenarios:
 *
 * 1. Forks at the closed-form crossings: A and B cross on their radical line x =
 *    -7 at y = +-sqrt(32), B and C at x = 7; each seam's first fork is the one
 *    with y > 0, within 1e-9 mm, its phases the points' angles about both
 *    centres within 1e-9 rad.
 * 2. Lobes are each child's own arcs: A keeps one lobe from atan2(sqrt(32), 7)
 *    round to its negative, holding its extremes at pi / 2, pi and 3 pi / 2; B
 *    keeps two, holding pi / 2 and 3 pi / 2 but not 0 and pi (inside its
 *    neighbours); C one.
 * 3. Seam A-B has heading (-sin 0.1, 0, cos 0.1) and normal (cos 0.1, 0, sin 0.1);
 *    seam B-C has normal (cos 0.1, 0, -sin 0.1), within 1e-12; each plane holds
 *    its forks and its heading.
 * 4. With B of radius 11 the A-B forks move to x = (196 + 81 - 121) / 28 - 14, y =
 *    +-sqrt(81 - (x + 14)^2); a tabulated fork of the base fixture would stand
 *    1.4 mm or more off B's new section where the composed fork stands on it;
 *    with A's axis leaned 0.5 the seam normal turns to (cos 0.25, 0, sin 0.25);
 *    with B an ellipse of half axes 9 and 6 each fork satisfies both
 *    equations.
 * 5. Refusals by name: sections 20 apart ("cross 0 times"); A and C at +-6
 *    overlapping though not neighbours ("not neighbours"); axes along the
 *    forks' chord ("runs along the chord"); one section alone ("at least
 *    two").
 * 6. The outline is one closed curve of four pieces on sections A, B, C, B, each
 *    ending within 1e-9 mm where the next begins, at a fork, where the tangent
 *    turns (sine above 0.5); the first piece's middle is A's extreme (-23, 0)
 *    with derivative (0, -9 (2 pi - 2 atan2(sqrt(32), 7))).
 * 7. Distances to the outline in the end plane: its own points 0 within 1e-9; the
 *    point (0, 23) is 14 off, (+-23, 0) is 0, (-7, 8) above a valley is
 *    hypot(7, 8) - 9, the origin 9.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes fork, lobe, seam, outline and distance checks with changed section geometry and invalid join premises.
 * @evidence contracts/development/testing.md#behavioral-verification Builds a composed end from three sampled section functions and measures the returned forks, phases, plane frames, pieces and distances before varying a radius or axis.
 * @evidence contracts/development/testing.md#independent-expectations The radical lines of equal radius-9 circles at spacing 14 lie halfway between their centres, with crossing ordinates ±√32. Section angles and half-angle axis bisectors independently determine phases and seam frames.
 */
export function test_engine_geometry_composed_end(): void {
  verify();
}
