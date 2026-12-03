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
 * 2. An immovable overlap has a world cell index beyond the exact integer
 *    range on one axis. The neighbouring-cell query counts the pair once.
 * 3. Candidate cells occur in reverse segment order. The movable endpoint
 *    leaves the earlier segment and coincides with the later one.
 * 4. World translation rounds distinct midpoints apart at both signs of
 *    `2 ** 53`. The overlapping endpoints still move by their respective
 *    inverse masses with Coulomb sliding.
 * 5. At both signs of `2 ** 1023`, adding endpoints overflows. With a small
 *    radius the world cell index also overflows. With a very large radius
 *    the world index is small enough and only the midpoint needs rescaling.
 * 6. A friction correction moves a later source into a neighbouring cell of
 *    a frozen candidate. The two contacts also hold at the large translation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the cell width, the coordinate boundaries and the live source query after a friction correction.
 * @evidence contracts/development/testing.md#behavioral-verification Projects the actual cord pair from packed position buffers and checks the contact count and corrected points.
 * @evidence contracts/development/testing.md#independent-expectations Endpoint penetration splits by inverse mass. Coulomb sliding removes the friction coefficient times penetration from tangential travel. The final case derives each successive projection from its endpoint gap and inspects the only movable particle.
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
    far,
    -1,
    0,
    far,
    -1,
    4,
    far,
    1,
    4,
    far,
    1,
    0,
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

  const slide = AutoMovieEngineSoftBody.prepareProjectSoftCordSelfContact({
    count: 4,
    radius: 0.125,
    friction: 0.5,
  });
  for (const sign of [-1, 1]) {
    const x: number = sign * 2 ** 53;
    const predicted: Float64Array = Float64Array.of(
      x,
      0,
      0,
      x + 2 * sign,
      0,
      0,
      x + 2 * sign,
      0.125,
      0,
      x + 4 * sign,
      0.125,
      0,
    );
    const position: Float64Array = predicted.slice();
    position[5] = -0.25;
    const inverseMass: Float64Array = Float64Array.of(0, 1, 3, 0);
    TestValidator.equals(
      `one overlap at ${x}`,
      slide({ position, predicted, inverseMass }),
      1,
    );
    // A 0.125 m penetration and 0.25 m tangential travel. Friction removes
    // 0.0625 m of travel. Both corrections split in the inverse-mass ratio 1:3.
    const expected: Float64Array = Float64Array.of(
      x,
      0,
      0,
      x + 2 * sign,
      -0.03125,
      -0.015625,
      x + 2 * sign,
      0.21875,
      0.046875,
      x + 4 * sign,
      0.125,
      0,
    );
    TestValidator.predicate(
      `packed projection at ${x} matches normal and sliding corrections`,
      predicted.every((value: number, i: number): boolean =>
        nclose(value, expected[i]!, 0),
      ),
    );
  }

  const extreme: number = 2 ** 1023;
  for (const x of [-extreme, extreme])
    for (const radius of [0.125, 2, 2 ** 992]) {
      const scale: number = radius === 0.125 ? 0.0625 : 1;
      const position: Float64Array = new Float64Array([
        x,
        -scale,
        0,
        x,
        -scale,
        4 * scale,
        x,
        scale,
        4 * scale,
        x,
        scale,
        0,
      ]);
      const predicted: Float64Array = position.slice();
      const project = AutoMovieEngineSoftBody.prepareProjectSoftCordSelfContact(
        {
          count: 4,
          radius,
          friction: 0,
        },
      );
      TestValidator.equals(
        `one immovable overlap at ${x} with radius ${radius}`,
        project({ position, predicted, inverseMass: new Float64Array(4) }),
        1,
      );
      TestValidator.predicate(
        `the immovable overlap at ${x} with radius ${radius} stays put`,
        predicted.every((value: number, i: number): boolean =>
          nclose(value, position[i]!, 0),
        ),
      );
    }

  const live = AutoMovieEngineSoftBody.prepareProjectSoftCordSelfContact({
    count: 6,
    radius: 2,
    friction: 1,
  });
  for (const x of [0, extreme]) {
    const position: Float64Array = new Float64Array([
      x,
      -2.875,
      1,
      x,
      -1.875,
      1,
      x,
      3.125,
      0,
      x,
      -4.875,
      0,
      x,
      -7.125,
      -3,
      x,
      -13.125,
      -3,
    ]);
    const predicted: Float64Array = position.slice();
    predicted[10] = -2.875;
    // The first contact restores Y to -4.875 through friction and puts Z at
    // -3. In the 10 m grid the midpoint drops from cell 0 to cell -1, so
    // the source now visits the later candidate in cell -2. Their endpoint
    // gap of 2.25 m yields a 1.75 m normal and tangential correction.
    TestValidator.equals(
      `two ordered contacts at ${x}`,
      live({
        position,
        predicted,
        inverseMass: Float64Array.of(0, 0, 0, 1, 0, 0),
      }),
      2,
    );
    TestValidator.predicate(
      `the second contact at ${x} reads the corrected source`,
      nclose(predicted[10]!, -3.125, 0) && nclose(predicted[11]!, -1.25, 0),
    );
  }
}
