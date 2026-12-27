import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseFacet } from "./ILooseFacet";
import { layCharts } from "./layCharts";
import { measureOnChart } from "./measureOnChart";

/** A triangle whose corners lie at these places of a flat piece. */
function facet(points: ILooseFacet["points"], places: readonly (readonly [number, number])[]): ILooseFacet {
  const [a, b, c] = places.map(([x, y]): [number, number, number] => [x, y, 0]);
  return { points, corners: [a!, b!, c!], area: 0, normal: [0, 0, 1] };
}

test("neighbours are measured on the piece that holds them both, and none is found over a seam", (): void => {
  // Two squares, each of two triangles. A seam joins them at the points 1 and 2, which lie elsewhere in the second.
  const facets: ILooseFacet[] = [
    facet([0, 1, 2], [[0, 0], [1, 0], [1, 1]]),
    facet([0, 2, 3], [[0, 0], [1, 1], [0, 1]]),
    facet([1, 4, 5], [[7, 0], [8, 0], [8, 1]]),
    facet([1, 5, 2], [[7, 0], [8, 1], [7, 1]]),
  ];
  // The request holds two other points before those of the sheet.
  const charts = layCharts([{ first: 2, facets }], 8);
  const apart = (a: number, b: number): number | null => measureOnChart(charts, [a + 2, b + 2], [1, -1]);
  assert.deepEqual([apart(1, 3), apart(0, 2)], [Math.sqrt(2), Math.sqrt(2)]);
  assert.deepEqual([apart(1, 2), apart(4, 2)], [1, Math.sqrt(2)]);
  assert.equal(apart(0, 4), null);
  assert.equal(measureOnChart(charts, [0, 2], [1, -1]), null);
  // The middle of the side from 0 to 1 and the corner 3 above it.
  assert.equal(measureOnChart(charts, [5, 2, 3], [1, -0.5, -0.5]), Math.sqrt(1.25));
});

test("a point that a piece holds at both sides of a dart lies at no single place of it", (): void => {
  // A fan round point 0. Its first and last side are sewn together, so point 1 lies at two places.
  const facets: ILooseFacet[] = [
    facet([0, 1, 2], [[0, 0], [1, 0], [0, 1]]),
    facet([0, 2, 3], [[0, 0], [0, 1], [-1, 0]]),
    facet([0, 3, 1], [[0, 0], [-1, 0], [0, -1]]),
  ];
  const charts = layCharts([{ first: 0, facets }], 4);
  assert.equal(measureOnChart(charts, [1, 2], [1, -1]), null);
  assert.equal(measureOnChart(charts, [2, 3], [1, -1]), Math.sqrt(2));
});
