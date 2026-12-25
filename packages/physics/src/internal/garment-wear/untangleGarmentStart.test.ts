import assert from "node:assert/strict";
import { test } from "vitest";

import { buildGarmentStartIncident } from "./buildGarmentStartIncident";
import { clearGarmentStart } from "./clearGarmentStart";
import type { GarmentPoint } from "./GarmentPoint";
import { prepareGarmentDistance } from "./prepareGarmentDistance";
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
  assert.equal(untangleGarmentStart({ points, faces, thickness, clear: () => {} }), false);
  assert.equal(new Set(side()).size, 1);
});

test("a cloth that is always put back where it crossed is told to cross still", (): void => {
  const lower = sheet((x, y) => [x, 0, y]);
  const upper = sheet((x, y) => [x + 0.003, 0.15 * (x + y) - 0.005, y + 0.004], lower.points.length);
  const points: Float64Array = Float64Array.from([...lower.points, ...upper.points].flat());
  const laid: Float64Array = points.slice();
  assert.equal(untangleGarmentStart({ points, faces: [...lower.faces, ...upper.faces], thickness: 0.001, clear: () => points.set(laid) }), true);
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

test("clearGarmentStart sparse round visits only the sorted incident face union", () => {
  // Six faces over 15 vertices with well-separated x-bands:
  // Face 0: [0, 1, 2], Face 1: [3, 4, 5], Face 2: [6, 7, 8],
  // Face 3: [1, 8, 9] (shared by BOTH 1 and 8), Face 4: [10, 11, 12], Face 5: [1, 13, 14].
  const points: (GarmentPoint | null)[] = [
    [0.0, 0.0, 0.0],
    [0.02, 0.0, 0.0],
    [0.0, 0.02, 0.0],
    [1.0, 0.0, 0.0],
    [1.02, 0.0, 0.0],
    [1.0, 0.02, 0.0],
    [2.0, 0.0, 0.0],
    [2.02, 0.0, 0.0],
    [2.0, 0.02, 0.0],
    [3.0, 0.0, 0.0],
    [4.0, 0.0, 0.0],
    [4.02, 0.0, 0.0],
    [4.0, 0.02, 0.0],
    [5.0, 0.0, 0.0],
    [5.0, 0.02, 0.0],
  ];
  const faces: number[] = [
    0, 1, 2,
    3, 4, 5,
    6, 7, 8,
    1, 8, 9,
    10, 11, 12,
    1, 13, 14,
  ];
  const faceMiddles: GarmentPoint[] = [];
  for (let f: number = 0; f < faces.length; f += 3) {
    const a = points[faces[f]!]!;
    const b = points[faces[f + 1]!]!;
    const c = points[faces[f + 2]!]!;
    faceMiddles.push([
      (a[0] + b[0] + c[0]) / 3,
      (a[1] + b[1] + c[1]) / 3,
      (a[2] + b[2] + c[2]) / 3,
    ]);
  }
  const probed: GarmentPoint[] = [];
  const clearSurface = (point: GarmentPoint) => {
    probed.push([point[0], point[1], point[2]]);
    return {
      gap: 10,
      at: [0, 0, -10] as GarmentPoint,
      normal: [0, 0, 1] as GarmentPoint,
      out: [0, 0, 1] as GarmentPoint,
    };
  };
  // Pass vertices in unsorted order [8, 1]; union of incident faces is [0, 2, 3, 5].
  const incident = buildGarmentStartIncident(faces, points.length);
  clearGarmentStart(points, faces, [clearSurface], 0.002, new Set([8, 1]), incident);
  // First 2 probes are vertices 1 and 8 in ascending order; next 4 probes are faces [0, 2, 3, 5].
  assert.equal(probed.length, 6);
  assert.deepEqual(probed[0], points[1]);
  assert.deepEqual(probed[1], points[8]);
  assert.deepEqual(probed.slice(2), [
    faceMiddles[0],
    faceMiddles[2],
    faceMiddles[3],
    faceMiddles[5],
  ]);
});

test("clearGarmentStart depth-1 centroid reuse makes 4 face probes on exact match and 5 on 1-ULP mismatch", () => {
  const flatPlane = (probed: GarmentPoint[]) => (point: GarmentPoint) => {
    probed.push([point[0], point[1], point[2]]);
    return {
      gap: 0.05,
      at: [point[0], point[1], -0.05] as GarmentPoint,
      normal: [0, 0, 1] as GarmentPoint,
      out: [0, 0, 1] as GarmentPoint,
    };
  };

  // Case 1: Exact binary64 match between prescreen (a+b+c)/3 and weighted thirds (1/3)*a + (1/3)*b + (1/3)*c.
  // maxEdge = 0.1875 * sqrt(2) ~= 0.2652; limit = 4 * 0.04 = 0.16 => maxDepth = 1.
  const exactPoints: (GarmentPoint | null)[] = [
    [0, 0, 0],
    [0.1875, 0, 0],
    [0, 0.1875, 0],
  ];
  const exactPrescreenX: number = (exactPoints[0]![0] + exactPoints[1]![0] + exactPoints[2]![0]) / 3;
  const exactWeightedX: number = (1 / 3) * exactPoints[0]![0] + (1 / 3) * exactPoints[1]![0] + (1 / 3) * exactPoints[2]![0];
  assert.equal(Object.is(exactPrescreenX, exactWeightedX), true);

  const exactProbed: GarmentPoint[] = [];
  clearGarmentStart(exactPoints, [0, 1, 2], [flatPlane(exactProbed)], 0.04, new Set([0]));
  // 1 vertex probe (vertex 0) + 4 face probes (1 prescreen reused at depth-0 AND central child + 3 corner children), instead of 6.
  assert.equal(exactProbed.length, 1 + 4);

  // Case 2: 1-ULP difference between prescreen (0.1+0.2+0.3)/3 and weighted thirds (1/3)*0.1 + (1/3)*0.2 + (1/3)*0.3.
  // Depth-0 must NOT reuse prescreen; depth-1 central child DOES reuse depth-0 => 5 face probes.
  const ulpPoints: (GarmentPoint | null)[] = [
    [0.1, 0, 0],
    [0.2, 0, 0],
    [0.3, 0.1875, 0],
  ];
  const ulpPrescreenX: number = (ulpPoints[0]![0] + ulpPoints[1]![0] + ulpPoints[2]![0]) / 3;
  const ulpWeightedX: number = (1 / 3) * ulpPoints[0]![0] + (1 / 3) * ulpPoints[1]![0] + (1 / 3) * ulpPoints[2]![0];
  assert.equal(Object.is(ulpPrescreenX, ulpWeightedX), false);

  const ulpProbed: GarmentPoint[] = [];
  clearGarmentStart(ulpPoints, [0, 1, 2], [flatPlane(ulpProbed)], 0.04, new Set([0]));
  // 1 vertex probe + 5 face probes (prescreen + depth-0 + 3 corner children; central child reuses depth-0).
  assert.equal(ulpProbed.length, 1 + 5);
  assert.equal(Object.is(ulpProbed[1]![0], ulpPrescreenX), true);
  assert.equal(Object.is(ulpProbed[2]![0], ulpWeightedX), true);
});

test("clearGarmentStart with prebuilt incident index preserves exact in-place multi-round updates", () => {
  const body = prepareGarmentDistance(box([0, 0, 0], [0.02, 0.02, 0.2]), false);
  const faces: number[] = [0, 1, 2, 1, 2, 3, 4, 5, 6];
  const initial = (): (GarmentPoint | null)[] => [
    [-0.05, 0.015, 0],
    [0.05, 0.015, 0],
    [0.05, 0.015, 0.05],
    [0.12, 0.015, 0.05],
    [0.5, 0, 0],
    [0.6, 0, 0],
    [0.5, 0, 0.1],
  ];
  const withoutIncident = initial();
  const withIncident = initial();
  const incident = buildGarmentStartIncident(faces, withoutIncident.length);
  clearGarmentStart(withoutIncident, faces, [body], 0.002);
  clearGarmentStart(withIncident, faces, [body], 0.002, undefined, incident);
  for (let i: number = 0; i < withoutIncident.length; ++i) {
    for (let k: number = 0; k < 3; ++k) {
      assert.equal(Object.is(withIncident[i]![k], withoutIncident[i]![k]), true);
    }
  }
});
