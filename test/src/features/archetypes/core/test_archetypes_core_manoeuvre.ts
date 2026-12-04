import { test_archetypes_core_manoeuvre as verify } from "../../../../../packages/archetypes/src/core/test_archetypes_core_manoeuvre.test";

/**
 * The geometry and admission of arc, wheel, station and follower samples, and
 * facing windows on an authored clock.
 *
 * Scenarios:
 *
 * 1. A half-turn visits the cardinal points. A radius below the speed range
 *    refuses with its feasible interval.
 * 2. Two wheel files keep distinct radii on the same ray. An outer file too
 *    fast reduces the greatest possible inner radius by the file spacing.
 * 3. A station follows a translating and turning frame. A follower waits at
 *    the origin and later reaches the leader's earlier corner.
 * 4. Two turns see the fixed point at the same headings on separate windows.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the floor samples, feasible radius bounds, moving station, follower distance and facing intervals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `arc`, `wheel`, `station`, `follow` and `facing` on typed planar inputs. A refused tight arc and fast outer file accompany legal plans. Rotated station offsets, distance-following around a corner and separate facing windows expose errors at each entry.
 * @evidence contracts/development/testing.md#independent-expectations Circle cardinal points and speed equal to radius times angular rate determine the sample positions and bounds. A quarter turn rotates the station offset from +X to -Z. One metre at two metres per second gives a half-second delay. A full turn per second defines facing edges at 30 and 90 degrees. Comparisons use 32 machine epsilons for bounded geometry and 40 halvings of an eighth-second bracket for facing edges.
 */
export function test_archetypes_core_manoeuvre(): void {
  verify();
}
