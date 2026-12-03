import { AutoMovieEngineSoftBody } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../internal/predicates";

/**
 * Cord self-contact finds each pair once across grid boundaries.
 *
 * Scenarios:
 *
 * 1. Two antiparallel segments of length four and radius two lie two metres apart
 *    with their midpoints in adjacent eight-metre cells. Repeat across the
 *    origin and across both signed 32-bit cell boundaries.
 * 2. An immovable overlap shares one cell beyond the exact integer range on
 *    one axis. The neighbouring-cell query counts the pair once.
 * 3. Candidate cells occur in reverse segment order. The movable endpoint
 *    leaves the earlier segment and coincides with the later one.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the cell width and the coordinate boundaries crossed by the contacting segments.
 * @evidence contracts/development/testing.md#behavioral-verification Projects the actual cord pair from packed position buffers and checks the contact count and corrected points.
 * @evidence contracts/development/testing.md#independent-expectations The two-metre penetration moves equally weighted endpoints one metre each, or a sole movable endpoint two metres. Coincidence at the later candidate contributes no correction.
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

  const far: number = 2 ** 57;
  const position: Float64Array = new Float64Array([
    far, -1, 0, far, -1, 4, far, 1, 4, far, 1, 0,
  ]);
  TestValidator.equals(
    "rounded neighbour coordinates count the same immovable pair once",
    project({
      position,
      predicted: position.slice(),
      inverseMass: new Float64Array(4),
    }),
    1,
  );

  const ordered = AutoMovieEngineSoftBody.prepareProjectSoftCordSelfContact({
    count: 6,
    radius: 2,
    friction: 0,
  });
  const stacked: Float64Array = new Float64Array([
    0, 0, 0, 4, 0, 0, 4, 2, 0, 0, 2, 0, 0, -2, 0, 4, -2, 0,
  ]);
  const projected: Float64Array = stacked.slice();
  ordered({
    position: stacked,
    predicted: projected,
    inverseMass: Float64Array.of(1, 0, 0, 0, 0, 0),
  });
  TestValidator.predicate(
    "segment order moves the endpoint away from the upper segment first",
    nclose(projected[1]!, -2, 0),
  );
}
