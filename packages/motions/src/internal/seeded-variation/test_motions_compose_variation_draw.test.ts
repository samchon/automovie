import type { IAutoMovieVector3 } from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { HUMAN_VARIATION_SPREADS } from "./HUMAN_VARIATION_SPREADS";
import { humanVariationDrawBasis } from "./humanVariationDrawBasis";
import { drawTruncatedNormalHumanVariationDisc as humanVariationDrawDisc } from "./drawTruncatedNormalHumanVariationDisc";
import { humanVariationDrawQuantity } from "./humanVariationDrawQuantity";
import { humanVariationDrawScalar } from "./humanVariationDrawScalar";
import { prepareHumanVariationDrawCell } from "./prepareHumanVariationDrawCell";
import { prepareHumanVariationDrawNormals } from "./prepareHumanVariationDrawNormals";
import { motionComplaints } from "../../../../../test/src/features/internal/motionComplaints";
import { motionVariationSource } from "../../../../../test/src/features/internal/motionVariationSource";

export function test_motions_compose_variation_draw(): void {
  const normal = prepareHumanVariationDrawNormals(1);
  function sample(seed: string, key: string): number {
    return normal(motionVariationSource({ seed }).series(key))[0]!;
  }
  const first: number = sample("same seed", "tempo");
  sample("same seed", "unrelated");
  assert.deepEqual(
    sample("same seed", "tempo"),
    first,
    "reordering named streams preserves a draw",
  );
  assert.ok(
    sample("other seed", "tempo") !== first &&
    sample("same seed", "stride") !== first,
    "the seed and stream name each distinguish a draw",
  );
  const complaints: motionComplaints.IGatherer = motionComplaints();
  const N: number = 400;
  function series(index: number) {
    return motionVariationSource({ index }).series("draw");
  }

  // 1. Normals.
  const values: number[] = [];
  for (let i: number = 0; i < N; i++) {
    const drawn: number[] = normal(series(i));
    values.push(...drawn);
  }
  const mean: number = values.reduce((a, b) => a + b, 0) / N;
  const sd: number = Math.sqrt(
    values.reduce((a, b) => a + (b - mean) ** 2, 0) / N,
  );
  complaints.check(
    `normals lie in [-2, 2] with mean ${mean.toFixed(4)} and deviation ${sd.toFixed(4)}`,
    values.every((v) => Math.abs(v) <= 2) &&
      Math.abs(mean) <= 0.05 &&
      Math.abs(sd - 0.8796) <= 0.05,
  );

  // 2. Disc.
  let inside: number = 0;
  let widest: number = 0;
  for (let i: number = 0; i < N; i++) {
    const [x, y] = humanVariationDrawDisc(series(i));
    const r: number = Math.hypot(x, y);
    widest = Math.max(widest, r);
    if (r <= 1) inside++;
  }
  complaints.check(
    `the disc stays within radius 2 (widest ${widest.toFixed(4)}) with ${(inside / N).toFixed(3)} within radius 1`,
    widest <= 2 + 1e-12 && Math.abs(inside / N - 0.455) <= 0.04,
  );

  // 3. Cells.
  const cell = prepareHumanVariationDrawCell([3, 0, 1]);
  for (const [value, bound] of [
    [0.2, 0.24],
    [0.6, 0.08],
    [2.5, 0.4],
    [0.5, 0],
    [5, 0],
  ] as const)
    complaints.check(
      `the cell of ${value} keeps ${cell(value)}, ${bound} expected`,
      Math.abs(cell(value) - bound) <= 1e-12,
    );
  complaints.check(
    "an axis of one name keeps nothing",
    prepareHumanVariationDrawCell([2])(2.3) === 0,
  );

  // 4. Basis.
  function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
    return a.x * b.x + a.y * b.y + a.z * b.z;
  }
  for (const direction of [
    { x: 0.3, y: -0.2, z: 2 },
    { x: 0, y: 5, z: 0.01 },
    { x: 0, y: 0, z: 0 },
  ]) {
    const [a, b, c] = humanVariationDrawBasis(direction) as [
      IAutoMovieVector3,
      IAutoMovieVector3,
      IAutoMovieVector3,
    ];
    const length: number = Math.hypot(direction.x, direction.y, direction.z);
    const along: IAutoMovieVector3 =
      length > 0
        ? {
            x: direction.x / length,
            y: direction.y / length,
            z: direction.z / length,
          }
        : { x: 0, y: 0, z: 1 };
    const det: number =
      a.x * (b.y * c.z - b.z * c.y) -
      a.y * (b.x * c.z - b.z * c.x) +
      a.z * (b.x * c.y - b.y * c.x);
    complaints.check(
      `the basis of (${direction.x}, ${direction.y}, ${direction.z}) is right-handed, orthonormal and along it`,
      Math.abs(dot(a, along) - 1) <= 1e-9 &&
        Math.abs(dot(a, b)) <= 1e-9 &&
        Math.abs(dot(a, c)) <= 1e-9 &&
        Math.abs(dot(b, c)) <= 1e-9 &&
        Math.abs(dot(b, b) - 1) <= 1e-9 &&
        Math.abs(dot(c, c) - 1) <= 1e-9 &&
        Math.abs(det - 1) <= 1e-9,
    );
  }

  // 5. Quantity and scalar.
  const spread = HUMAN_VARIATION_SPREADS.place;
  const novice: number = humanVariationDrawQuantity(
    motionVariationSource({ skill: 0 }),
    "path",
    spread,
  );
  const elite: number = humanVariationDrawQuantity(
    motionVariationSource({ skill: 1 }),
    "path",
    spread,
  );
  complaints.check(
    `the spread lies between its ends and narrows with skill (${novice.toFixed(4)} to ${elite.toFixed(4)})`,
    novice <= spread[0] + 1e-12 &&
      elite >= spread[1] - 1e-12 &&
      elite <= novice,
  );
  for (const bound of [0.005, 0.02, 1]) {
    let largest: number = 0;
    for (let i: number = 0; i < 100; i++)
      largest = Math.max(
        largest,
        Math.abs(
          humanVariationDrawScalar(
            motionVariationSource({ index: i }),
            "slot",
            "path",
            spread,
            1,
            bound,
          ),
        ),
      );
    complaints.check(
      `an offset bounded by ${bound} reaches ${largest.toFixed(5)}`,
      largest <= bound + 1e-12,
    );
  }
  complaints.check(
    "no room gives no offset",
    humanVariationDrawScalar(motionVariationSource(), "slot", "path", spread, 1, 0) === 0,
  );
  complaints.assert("every draw and bound rule is as documented");
}
