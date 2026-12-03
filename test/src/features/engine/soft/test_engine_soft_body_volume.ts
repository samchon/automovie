import { AutoMovieEngineSoftBody } from "@automovie/engine";
import type { IAutoMovieSoftBodyDomain } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { softPanel } from "../../internal/softPanel";

/**
 * A closed sheet's volume is the closed form of the solid it wraps.
 *
 * Scenarios:
 *
 * 1. A tube of four columns round a 2 m square and two rows 1 m apart, its end
 *    rows capped, encloses the 2 × 2 × 1 box: 4 m³.
 * 2. A sphere of three rows, its end rows gathered to poles 1 m above and below
 *    a ring of four particles 1 m out, encloses the octahedron: 4/3 m³.
 * 3. The same tube with its columns turning the other way reads −4 m³.
 * 4. Moving the box keeps its volume.
 */
export function test_engine_soft_body_volume(): void {
  // Columns turn right-handedly about +Y, the way the rows advance.
  const ring: readonly (readonly [number, number])[] = [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ];
  const box: number[] = [];
  for (const y of [0, 1]) for (const [x, z] of ring) box.push(x, y, z);
  TestValidator.predicate("box", nclose(volume(4, 2, box), 4, 1e-12));
  TestValidator.predicate(
    "moved box",
    nclose(
      volume(
        4,
        2,
        box.map((value: number, index: number): number =>
          index % 3 === 0 ? value + 3 : value,
        ),
      ),
      4,
      1e-12,
    ),
  );
  const reversed: number[] = [];
  for (const y of [0, 1])
    for (const [x, z] of [...ring].reverse()) reversed.push(x, y, z);
  TestValidator.predicate(
    "inside-out box",
    nclose(volume(4, 2, reversed), -4, 1e-12),
  );

  const octahedron: number[] = [];
  for (let i: number = 0; i < 4; ++i) octahedron.push(0, -1, 0);
  for (const [x, z] of [
    [1, 0],
    [0, -1],
    [-1, 0],
    [0, 1],
  ] as const)
    octahedron.push(x, 0, z);
  for (let i: number = 0; i < 4; ++i) octahedron.push(0, 1, 0);
  TestValidator.predicate(
    "octahedron",
    nclose(volume(4, 3, octahedron, "sphere"), 4 / 3, 1e-12),
  );
}

function volume(
  columns: number,
  rows: number,
  position: number[],
  closure: "tube" | "sphere" = "tube",
): number {
  const domain: IAutoMovieSoftBodyDomain = softPanel({
    columns,
    rows,
    overrides: {
      rest: position,
      pressure: { amount: 1, ambient: 0, closure },
    },
  });
  return AutoMovieEngineSoftBody.prepareSoftBodyVolume(domain)(position);
}
