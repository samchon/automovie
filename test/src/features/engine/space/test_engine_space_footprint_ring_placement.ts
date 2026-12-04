import { AutoMovieEngineSpace } from "@automovie/engine";
import type {
  AutoMovieRingPlacement,
  IAutoMovieFootprintRing,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * Classify a footprint with a prepared edge pass and a live planar fallback.
 *
 * Scenarios:
 *
 * 1. A rectangular footprint includes its near rims and excludes the hole's
 *    interior and the outer ring's exterior.
 * 2. A long edge reconstructs a rounded endpoint outside its raw vertex box.
 * 3. A query past the prepared rim still observes an updated planar ring.
 * 4. Edge queries outside the finite arithmetic range retain their refusals.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the ordinary, rounded and refused footprint reads and the prepared/live input split.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares each typed ring through the public footprint operations, then classifies ordinary queries, changes the supplied planar coordinates and observes numerical refusals.
 * @evidence contracts/development/testing.md#independent-expectations A rectangle's nanometre rim includes a half-nanometre offset. The long edge's span rounds to -2^55 and its reconstructed endpoint is zero. The tiny edge squares to zero when scaled against 1 m, and the overflowing probe subtracts endpoints of opposite sign.
 */
export function test_engine_space_footprint_ring_placement(): void {
  function point(x: number, z: number): IAutoMovieVector3 {
    return { x, y: 0, z };
  }
  const ring: IAutoMovieFootprintRing = AutoMovieEngineSpace.footprintRing([
    point(0, 0),
    point(2, 0),
    point(2, 2),
    point(0, 2),
  ]);
  const placement: (x: number, z: number) => AutoMovieRingPlacement =
    AutoMovieEngineSpace.prepareFootprintRingPlacement(ring);
  const queries: readonly [number, number, AutoMovieRingPlacement][] = [
    [-0, 1, "boundary"],
    [-0.5e-9, 1, "boundary"],
    [-2e-9, 1, "outside"],
    [1, -10, "outside"],
    [10, 1, "outside"],
    [1, 10, "outside"],
    [1, 1, "inside"],
  ];
  TestValidator.equals(
    "the rectangular rim, interior and exterior",
    queries.map(([x, z]) => placement(x, z)),
    queries.map(([, , expected]) => expected),
  );
  const contains: (x: number, z: number) => boolean =
    AutoMovieEngineSpace.prepareFootprintContains({
      outer: ring,
      holes: [
        AutoMovieEngineSpace.footprintRing([
          point(0.5, 0.5),
          point(1.5, 0.5),
          point(1.5, 1.5),
          point(0.5, 1.5),
        ]),
      ],
    });
  TestValidator.equals(
    "the hole's interior and rim",
    [contains(1, 1), contains(0.5 + 0.5e-9, 1), contains(0.25, 1)],
    [false, true, true],
  );

  const long: (x: number, z: number) => AutoMovieRingPlacement =
    AutoMovieEngineSpace.prepareFootprintRingPlacement(
      AutoMovieEngineSpace.footprintRing([
        point(2 ** 55, 0),
        point(1, 0),
        point(1, 4),
        point(2 ** 55, 4),
      ]),
    );
  TestValidator.equals(
    "the rounded end of the long edge",
    long(0, 0),
    "boundary",
  );

  for (const vertex of ring.plan) vertex.x += 10;
  TestValidator.equals("the current planar ring", placement(11, 1), "inside");

  const tiny: (x: number, z: number) => AutoMovieRingPlacement =
    AutoMovieEngineSpace.prepareFootprintRingPlacement(
      AutoMovieEngineSpace.footprintRing([
        point(0, 0),
        point(4 * Number.MIN_VALUE, 0),
        point(0, 1),
      ]),
    );
  TestValidator.error("an unrepresentable scaled edge", () => tiny(1, 0));

  const large: (x: number, z: number) => AutoMovieRingPlacement =
    AutoMovieEngineSpace.prepareFootprintRingPlacement(
      AutoMovieEngineSpace.footprintRing([
        point(-Number.MAX_VALUE / 2, 0),
        point(-Number.MAX_VALUE / 4, 0),
        point(-Number.MAX_VALUE / 4, 1),
      ]),
    );
  TestValidator.error("an overflowing probe difference", () =>
    large(Number.MAX_VALUE, 0),
  );
}
