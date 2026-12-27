import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseFacet } from "./ILooseFacet";
import { layThreads } from "./layThreads";
import { pairFacets } from "./pairFacets";

/** Count a read of the corners when a direction along a side is taken. */
function triangle(points: ILooseFacet["points"], read: () => void): ILooseFacet {
  return {
    points,
    get corners(): ILooseFacet["corners"] {
      read();
      return [[0, 0, 0], [1, 0, 0], [0, 1, 0]];
    },
    normal: [0, 0, 1],
    area: 0.5,
  };
}

test("stated threads need only their projections, even beside an empty triangle", (): void => {
  let reads: number = 0;
  const one = triangle([0, 1, 2], () => ++reads);
  const facets = [one, triangle([1, 0, 3], () => ++reads), { ...one, area: 0 }];
  reads = 0;
  assert.deepEqual(layThreads(facets, [[3, 4, 7], [0, -2, 0], null], pairFacets(facets)),
    [[0.6, 0.8, 0], [0, -1, 0], [0, 0, 0]]);
  assert.equal(reads, 0);
});

test("separate pieces read their own sides once to choose the first thread", (): void => {
  const counts: number[] = [];
  for (const count of [100, 200]) {
    let reads: number = 0;
    const facets = Array.from({ length: count }, (_, i) =>
      triangle([3 * i, 3 * i + 1, 3 * i + 2], () => ++reads));
    const found = layThreads(facets, facets.map(() => null), pairFacets(facets));
    assert.deepEqual(found, facets.map(() => [1, 0, 0]));
    counts.push(reads);
  }
  assert.deepEqual(counts, [300, 600]);
});

test("the first thread wins a shared side in either winding and a tie between right angles", (): void => {
  let reads: number = 0;
  const read = (): void => { ++reads; };
  const facets = [triangle([0, 1, 2], read), triangle([1, 0, 3], read), triangle([0, 1, 4], read)];
  const mates = pairFacets(facets);
  const x: AutoMovieVector3Tuple = [1, 0, 0];
  const y: AutoMovieVector3Tuple = [0, 1, 0];
  const reverse: AutoMovieVector3Tuple = [-1, -0, -0];
  assert.deepEqual(layThreads(facets, [x, [0, 0, 1], y], mates), [x, reverse, y]);
  assert.deepEqual(layThreads(facets, [null, null, null], mates), [x, reverse, x]);
  assert.equal(reads, 2 + 9 + 3);
});
