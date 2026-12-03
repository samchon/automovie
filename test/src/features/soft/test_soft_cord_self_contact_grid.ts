import { AutoMovieEngineSoftBody } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../internal/predicates";

/**
 * One cord self-contact projects across a grid boundary at high coordinates.
 *
 * Scenarios:
 *
 * 1. Two antiparallel segments of length four and radius two lie two metres apart
 *    with their midpoints in adjacent eight-metre cells. Repeat across the
 *    origin and across both signed 32-bit cell boundaries.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the cell width and the coordinate boundaries crossed by the contacting segments.
 * @evidence contracts/development/testing.md#behavioral-verification Projects the actual cord pair from packed position buffers and checks the contact count and corrected points.
 * @evidence contracts/development/testing.md#independent-expectations The first bottom endpoint and last top endpoint are equally weighted. The two-metre penetration moves them one metre each in opposite directions and leaves the other particles still.
 */
export function test_soft_cord_self_contact_grid(): void {
  const project = AutoMovieEngineSoftBody.prepareProjectSoftCordSelfContact({
    count: 4,
    radius: 2,
    friction: 0,
  });
  const inverseMass = Float64Array.of(1, 1, 1, 1);
  for (const boundary of [0, -(2 ** 34), 2 ** 34]) {
    const position: Float64Array = Float64Array.of(
      boundary,
      boundary - 1,
      -boundary,
      boundary + 4,
      boundary - 1,
      -boundary,
      boundary + 4,
      boundary + 1,
      -boundary,
      boundary,
      boundary + 1,
      -boundary,
    );
    const predicted: Float64Array = position.slice();
    const contacts: number = project({ position, predicted, inverseMass });
    TestValidator.equals(`one contact across ${boundary}`, contacts, 1);
    TestValidator.predicate(
      `only the closest endpoints move at ${boundary}`,
      predicted.every((value: number, i: number): boolean =>
        nclose(value, position[i]! + (i === 1 ? -1 : i === 10 ? 1 : 0), 0),
      ),
    );
  }
}
