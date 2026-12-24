import assert from "node:assert/strict";
import { test } from "vitest";

import { clearGarmentStart } from "./clearGarmentStart";
import type { GarmentPoint } from "./GarmentPoint";
import { prepareGarmentDistance } from "./prepareGarmentDistance";
import { sliceGarmentWearer } from "./sliceGarmentWearer";
import { untangleGarmentStart } from "./untangleGarmentStart";

const SPACING: number = 0.02;
const COUNT: number = 8;

/** A square sheet of the chart, its rows along the second axis. */
function sheet(place: (x: number, y: number) => GarmentPoint, first: number = 0): { points: GarmentPoint[]; faces: number[] } {
  const points: GarmentPoint[] = [];
  const faces: number[] = [];
  for (let row: number = 0; row <= COUNT; ++row)
    for (let column: number = 0; column <= COUNT; ++column) {
      points.push(place(column * SPACING, row * SPACING));
      if (row === COUNT || column === COUNT) continue;
      const i: number = first + row * (COUNT + 1) + column;
      faces.push(i, i + 1, i + COUNT + 2, i, i + COUNT + 2, i + COUNT + 1);
    }
  return { points, faces };
}

/** A closed box with outward faces. */
function box([x, y, z]: GarmentPoint, [a, b, c]: GarmentPoint): { positions: number[]; indices: number[] } {
  return {
    positions: Array.from({ length: 8 }, (_, i) =>
      [i & 1 ? x + a : x - a, i & 2 ? y + b : y - b, i & 4 ? z + c : z - c]).flat(),
    indices: [0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5],
  };
}

test("a corner of a cloth that passes through another sheet comes back out, and the cloth ends apart", () => {
  // The upper sheet leans, so that its first corner lies below the lower one.
  const lower = sheet((x, y) => [x, 0, y]);
  const upper = sheet((x, y) => [x + 0.003, 0.15 * (x + y) - 0.005, y + 0.004], lower.points.length);
  const thickness: number = 0.001;
  const points: Float64Array = Float64Array.from([...lower.points, ...upper.points].flat());
  const faces: number[] = [...lower.faces, ...upper.faces];
  const side = (): number[] => {
    const nearest = prepareGarmentDistance({ positions: points.slice(0, 3 * lower.points.length), indices: lower.faces }, true);
    return upper.points.map((_, i) => {
      const p = points.subarray(3 * (lower.points.length + i)) as unknown as GarmentPoint;
      const { at, normal } = nearest([p[0], p[1], p[2]]);
      return Math.sign((p[1] - at[1]) * normal[1]);
    });
  };
  assert.equal(new Set(side()).size, 2);
  untangleGarmentStart({
    points, faces, thickness, clear: () => {},
  });
  assert.equal(new Set(side()).size, 1);
});

test("two sheets that lie too close move apart until the cloth fits between them", (): void => {
  const thickness: number = 0.002;
  const lower = sheet((x, y) => [x, 0, y]);
  const upper = sheet((x, y) => [x + 0.004, 0.0005, y + 0.003], lower.points.length);
  const points: Float64Array = Float64Array.from([...lower.points, ...upper.points].flat());
  untangleGarmentStart({ points, faces: [...lower.faces, ...upper.faces], thickness, clear: () => {} });
  const nearest = prepareGarmentDistance({ positions: points.slice(0, 3 * lower.points.length), indices: lower.faces }, true);
  for (let i: number = lower.points.length; i < points.length / 3; ++i) {
    const { gap } = nearest([points[3 * i]!, points[3 * i + 1]!, points[3 * i + 2]!]);
    assert.ok(Math.abs(gap) >= thickness, `${i}: ${gap}`);
  }
});

test("a face is moved off a body that only its middle meets, and nothing else moves", () => {
  // The body reaches between the corners of the first face.
  const body = prepareGarmentDistance(box([0, 0, 0], [0.02, 0.02, 0.2]), false);
  const points: (GarmentPoint | null)[] = [
    [-0.05, 0.015, 0], [0.05, 0.015, 0], [0.05, 0.015, 0.05], [0.5, 0, 0], [0.6, 0, 0], [0.5, 0, 0.1], null,
  ];
  const far = points.slice(3);
  clearGarmentStart(points, [0, 1, 2, 3, 4, 5, 4, 5, 6], [body], 0.002);
  assert.deepEqual(points.slice(3), far);
  const [a, b, c] = points as GarmentPoint[];
  for (let u: number = 0; u <= 40; ++u)
    for (let v: number = 0; v <= 40 - u; ++v) {
      const { gap } = body([0, 1, 2].map((k) => (u * a![k]! + v * b![k]! + (40 - u - v) * c![k]!) / 40) as unknown as GarmentPoint);
      assert.ok(gap > 0, `${gap}`);
    }
});

test("a plane cuts one outline out of each limb it crosses", () => {
  const legs = [box([-0.1, 0, 0], [0.05, 0.4, 0.06]), box([0.1, 0, 0], [0.05, 0.4, 0.06])];
  const body = {
    positions: legs.flatMap(({ positions }) => positions),
    indices: legs.flatMap(({ indices }, k) => indices.map((i) => i + 8 * k)),
  };
  const outlines = sliceGarmentWearer(body, [0, 0.1, 0], [0, 1, 0]);
  assert.equal(outlines.length, 2);
  for (const outline of outlines) {
    const read = (axis: number): number[] => outline.filter((_, i) => i % 3 === axis);
    assert.ok(read(1).every((y) => Math.abs(y - 0.1) < 1e-12));
    assert.ok(Math.abs(Math.max(...read(0)) - Math.min(...read(0)) - 0.1) < 1e-12);
    assert.ok(Math.abs(Math.max(...read(2)) - Math.min(...read(2)) - 0.12) < 1e-12);
  }
  assert.deepEqual(sliceGarmentWearer(body, [0, 0.5, 0], [0, 1, 0]), []);
});
