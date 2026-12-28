import assert from "node:assert/strict";
import { test } from "vitest";

import { buildGarmentStartIncident } from "./buildGarmentStartIncident";
import { clearGarmentStart } from "./clearGarmentStart";
import { freeGarmentStart } from "./freeGarmentStart";
import type { GarmentPoint } from "./GarmentPoint";
import { garmentProbe } from "./garmentProbe";
import { prepareGarmentClearance } from "./prepareGarmentClearance";
import { prepareGarmentCharts } from "./prepareGarmentCharts";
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

test("reads a free triangle once for its boxes and never searches for stationary neighbours on the first round", () => {
  let reads: number = 0;
  const start = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0);
  const points = new Proxy(start, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key, target);
    },
  });
  const first: number[] = [];
  const result = untangleGarmentStart({
    points, faces: [0, 1, 2], thickness: 0.001,
    charts: prepareGarmentCharts([0, 1, 2], 3, () => assert.fail("No contact needs a chart.")),
    clear: () => assert.fail("No point is near a separate feature."),
    begins: (count) => first.push(count),
  });
  assert.deepEqual(first, [0]);
  assert.deepEqual(result, []);
  // One face, three edges for piercing, three points and three edges for proximity.
  assert.equal(reads, 3 * (3 + 3 * 2 + 3 + 3 * 2));
});

test("a narrow flat piece keeps its width across a diagonal but separates at a fold or seam", () => {
  // A 1 by 10 mm rectangle. The altitude to its diagonal is 10 / sqrt(101) mm.
  const flat = [{ x: 0, y: 0 }, { x: 0.001, y: 0 }, { x: 0, y: 0.01 }, { x: 0.001, y: 0.01 }];
  const rest = Float64Array.from(flat.flatMap(({ x, y }) => [x, y, 0]));
  const faces = [0, 1, 2, 2, 1, 3];
  const clear = (points: Float64Array, seam: boolean): void => {
    const initial: number[] = [];
    const result = freeGarmentStart({
      indices: faces.map((_, i) => i), particles: faces, masses: [1, 2, 2, 1],
      flat: faces.map((i) => flat[i]!), panels: faces.map((_, i) => seam && i >= 3 ? "back" : "front"),
    }, points, [], 0.001, 0.0013, (n) => initial.push(n));
    assert.deepEqual(initial, [0]);
    assert.deepEqual(result, []);
  };
  const still = rest.slice();
  clear(still, false);
  for (const [i, v] of still.entries()) assert.ok(Math.abs(v - rest[i]!) < 1e-12);
  const sewn = rest.slice();
  clear(sewn, true);
  assert.ok(sewn[3]! - sewn[0]! > 0.001);
  const squeezed = rest.map((v, i) => i % 3 === 0 ? v / 4 : v);
  clear(squeezed, false);
  assert.ok(squeezed[3]! - squeezed[0]! > 0.00025);
  assert.ok(squeezed[3]! - squeezed[0]! < 0.002);

  // Turn the far corner about the diagonal, cos = -4/5, sin = 3/5.
  const bent = rest.slice();
  bent[9]! -= 0.001 * 180 / 101;
  bent[10]! -= 0.001 * 18 / 101;
  bent[11] = 0.006 / Math.sqrt(101);
  const before = bent[11]!;
  clear(bent, false);
  assert.ok(bent[11]! - bent[2]! > before);
});

test("a carried patch reuses its flat places across compression and recovery", () => {
  const points = Float64Array.of(0, 0, 0, 0.001, 0, 0, 0, 0.01, 0, 0.001, 0.01, 0);
  const faces = [0, 1, 2, 2, 1, 3];
  let reads = 0;
  const charts = prepareGarmentCharts(faces, 4, (i) => {
    ++reads;
    const row = 3 * faces[i]!;
    return { x: points[row]!, y: points[row + 1]! };
  });
  for (const scale of [1, 0.25, 1]) {
    const posed = points.map((v, i) => i % 3 === 0 ? scale * v : v);
    untangleGarmentStart({ points: posed, faces, charts, thickness: 0.001, clear: () => {} });
    if (scale === 1) {
      for (const [i, v] of posed.entries()) assert.ok(Math.abs(v - points[i]!) < 1e-12);
    } else assert.ok(posed[3]! - posed[0]! > 0.00025);
    assert.equal(reads, 6);
  }
});

test("a corner of a cloth that passes through another sheet comes back out, and the cloth ends apart", () => {
  // The upper sheet leans, so that its first corner lies below the lower one.
  const lower = sheet((x, y) => [x, 0, y]);
  const upper = sheet((x, y) => [x + 0.003, 0.15 * (x + y) - 0.005, y + 0.004], lower.points.length);
  const thickness: number = 0.001;
  const points: Float64Array = Float64Array.from([...lower.points, ...upper.points].flat());
  const faces: number[] = [...lower.faces, ...upper.faces];
  const original = points.slice();
  const side = (): number[] => {
    const nearest = prepareGarmentDistance({ positions: points.slice(0, 3 * lower.points.length), indices: lower.faces }, true);
    return upper.points.map((_, i) => {
      const p = points.subarray(3 * (lower.points.length + i)) as unknown as GarmentPoint;
      const { at, normal } = nearest([p[0], p[1], p[2]]);
      return Math.sign((p[1] - at[1]) * normal[1]);
    });
  };
  assert.equal(new Set(side()).size, 2);
  const first: number[] = [];
  assert.deepEqual(untangleGarmentStart({ points, faces, thickness, clear: () => {}, begins: (n) => first.push(n) }), []);
  assert.equal(first.length, 1);
  assert.ok(first[0]! > 0);
  assert.equal(new Set(side()).size, 1);
  // Both disconnected pieces carry the very same flat square. The flat
  // distance must not curtail the contour move or the subsequent separation.
  const flat = lower.points.map(([x, , y]) => ({ x, y }));
  const initial: number[] = [];
  assert.deepEqual(freeGarmentStart({
    indices: faces, flat: [...flat, ...flat],
    particles: Array.from({ length: 2 * flat.length }, (_, i) => i),
    masses: new Array<number>(2 * flat.length).fill(1),
    panels: new Array<string>(2 * flat.length).fill("sheet"),
  }, original, [], thickness, 0.0013, (n) => initial.push(n)), []);
  assert.deepEqual(initial, first);
  assert.deepEqual(original, points);
});

test("a belly that hangs far through another sheet is not held there by the distance the two keep", (): void => {
  const lower = sheet((x, y) => [x, 0, y]);
  const count: number = lower.points.length;
  for (const deep of [0.0025, 0.004, 0.006, 0.01]) {
    const upper = sheet((x, y) => {
      const [u, v] = [(x - 0.077) / 0.05, (y - 0.076) / 0.05];
      return [x + 0.003, deep * (u * u + v * v - 1), y + 0.004];
    }, count);
    const thickness: number = 0.001;
    const points: Float64Array = Float64Array.from([...lower.points, ...upper.points].flat());
    const laid: Float64Array = points.slice();
    const firsts: Float64Array[] = [];
    const left = untangleGarmentStart({
      points, faces: [...lower.faces, ...upper.faces], thickness, clear: () => { firsts.push(points.slice()); },
    });
    assert.deepEqual(left, []);
    // An edge from above to below passes through the lower sheet. Its end below rises in the first
    // round by more than the cloth is thick, however near to the wrong side of the sheet it lies.
    const hung: Set<number> = new Set();
    for (const [k, a] of upper.faces.entries()) {
      const b: number = upper.faces[k % 3 === 2 ? k - 2 : k + 1]!;
      // Both triangles of a cell lie in one plane, so the crossing runs straight over the side between them and asks nothing there.
      if (Math.abs(a - b) === COUNT + 2) continue;
      for (const [high, low] of [[a, b], [b, a]] as const) if (laid[3 * high + 1]! > 0 && laid[3 * low + 1]! < 0) hung.add(low);
    }
    assert.ok(hung.size > 0);
    const rises: number[] = [...hung].map((i) => firsts[0]![3 * i + 1]! - laid[3 * i + 1]!);
    assert.ok(Math.min(...rises) > thickness, `${deep}: ${rises}`);
  }
});

test("a long edge that grazes thin triangles is taken out without tearing them apart", (): void => {
  // A fan of eight triangles, 10 cm long and 2.5 mm wide at their ends. The edge of a wide triangle runs across it,
  // 60 cm long, and passes through one of them. At the side of the fan it is 0.3 mm deep.
  const [width, thickness] = [0.0025, 0.001];
  const fan: GarmentPoint[] = [[0, 0, 0], ...Array.from({ length: 9 }, (_, i): GarmentPoint => [(i - 4) * width, 0, 0.1])];
  const edge: GarmentPoint[] = [[-0.3, 0.01, 0.08], [0.3, -0.0099, 0.08], [0, 0.01, 0.5]];
  const points: Float64Array = Float64Array.from([...fan, ...edge].flat());
  const laid: Float64Array = points.slice();
  const faces: number[] = [...Array.from({ length: 8 }, (_, i) => [0, i + 1, i + 2]).flat(), 10, 12, 11];
  assert.deepEqual(untangleGarmentStart({ points, faces, thickness, clear: () => {} }), []);
  const apart = (from: Float64Array, a: number, to: Float64Array, b: number): number =>
    Math.sqrt([0, 1, 2].reduce((sum, k) => sum + (from[3 * a + k]! - to[3 * b + k]!) * (from[3 * a + k]! - to[3 * b + k]!), 0));
  for (let i: number = 1; i < 9; ++i) {
    const wide: number = apart(points, i, points, i + 1);
    assert.ok(wide < 2 * width, `${i}: ${wide}`);
  }
  // Apart they lie by leaving the depth and one thickness, so nothing has to go ten times as far.
  for (let i: number = 0; i < 13; ++i) {
    const gone: number = apart(laid, i, points, i);
    assert.ok(gone < 10 * (0.0003 + thickness), `${i}: ${gone}`);
  }
});

test("a cloth that is always put back where it crossed is told to cross still", (): void => {
  const lower = sheet((x, y) => [x, 0, y]);
  const upper = sheet((x, y) => [x + 0.003, 0.15 * (x + y) - 0.005, y + 0.004], lower.points.length);
  const points: Float64Array = Float64Array.from([...lower.points, ...upper.points].flat());
  const laid: Float64Array = points.slice();
  const left = untangleGarmentStart({ points, faces: [...lower.faces, ...upper.faces], thickness: 0.001, clear: () => points.set(laid) });
  assert.ok(left.length > 0);
  // Each names an edge of one sheet and a face of the other.
  const above = (particle: number): boolean => particle >= lower.points.length;
  for (const [a, b, ...face] of left) assert.ok(above(a!) === above(b!) && face.every((c) => above(c) !== above(a!)), String([a, b, face]));
});

test("a local crossing reads other panels once and carries a nearby point through later rounds", () => {
  const faces = [0, 1, 2, 3, 4, 5];
  const local = Float64Array.of(
    0, 0, 0, 1, 0, 0, 0, 1, 0,
    0.25, 0.25, -0.125, 0.25, 0.25, 0.125, 0.5, 0.25, 0.125,
    0.015625, 0.015625, 0.0005,
  );
  const reads: number[] = [];
  function separate(extra: number) {
    const source = new Float64Array(local.length + 3 * extra);
    source.set(local);
    source.fill(2, local.length);
    let visits = 0;
    let rounds = 0;
    const points = new Proxy(source, {
      get(target, key) {
        if (rounds && typeof key === "string" && /^\d+$/u.test(key) && Number(key) >= local.length) ++visits;
        if (key === "slice") return target.slice.bind(target);
        return Reflect.get(target, key, target);
      },
    });
    const moved: number[][] = [];
    const crossings = untangleGarmentStart({
      points, faces, thickness: 0.001,
      clear(rows) {
        ++rounds;
        moved.push([...rows]);
      },
    });
    assert.ok(rounds > 1);
    assert.ok(moved[0]!.includes(6));
    assert.notEqual(source[20], local[20]);
    assert.ok(source.subarray(local.length).every((v) => v === 2));
    if (extra) reads.push(visits);
    return { crossings, moved, positions: source.slice(0, local.length) };
  }
  const expected = separate(0);
  for (const n of [32, 64]) assert.deepEqual(separate(n), expected);
  assert.deepEqual(reads, [0, 0]);
});

test("Refit affected garment faces and prove topology reuse across poses", () => {
  const costs: number[] = [];
  function trace(count: number) {
    const local = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0.25, 0.25, -0.125, 0.25, 0.25, 0.125, 0.5, 0.25, 0.125];
    const far = Array.from({ length: count }, (_, i) => [3 + i, 0, 0, 3 + i, 1, 0, 3 + i, 0, 1]).flat();
    const source = Float64Array.of(...local, ...far);
    const faces = Array.from({ length: source.length / 3 }, (_, i) => i);
    let rounds = 0;
    let reads = 0;
    const points = new Proxy(source, {
      get(target, key) {
        if (rounds === 1 && typeof key === "string" && /^\d+$/u.test(key) && Number(key) >= local.length) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const result = untangleGarmentStart({
      points, faces, thickness: 0.001,
      clear() {
        ++rounds;
        // Only one endpoint is allowed to leave its original position.
        source.set(local.slice(0, 9));
        source.set(local.slice(12), 12);
      },
    });
    assert.ok(rounds > 1);
    assert.deepEqual(Array.from(source.slice(local.length)), far);
    // Each far coordinate is compared and retained once. It contributes
    // to no new face box and no closest-feature check in this round.
    if (count) costs.push(reads);
    return { result, rounds, positions: source.slice(0, local.length) };
  }
  const baseline = trace(0);
  for (const count of [8, 16]) assert.deepEqual(trace(count), baseline);
  assert.deepEqual(costs, [2 * 9 * 8, 2 * 9 * 16]);
});

test("a held crossing near a triangle rim agrees with the supplied pose check at every scale", (): void => {
  for (const scale of [1 / 8, 1, 8])
    for (const y of [-1 / 128, 0, 1 / 128, 1 / 4]) {
      // The upright triangle cuts the horizontal one at x = 1/4 and 3/8
      // only for y > 0. At y = 0 it touches the boundary.
      const points = Float64Array.of(
        0, 0, 0, 1, 0, 0, 0, 1, 0,
        0.25, y, -0.125, 0.25, y, 0.125, 0.5, y, 0.125,
      ).map((v) => v * scale);
      checkHeldCrossing(points, [0, 1, 2, 3, 4, 5], 0.001 * scale, y > 0 ? 2 : 0);
    }
});

test("a pierced edge still crosses when the two wings pull equally in opposite directions", (): void => {
  // Each end of the contour lies on an edge of both sheets. Only the
  // central vertical edge passes strictly through the other triangle.
  const points = Float64Array.of(
    0, 0, 0, 1, 0, 0, 0, 1, 0,
    0.25, 0.25, -0.125, 0.25, 0.25, 0.125, -0.25, 0.25, 0.125, 1.25, 0.25, 0.125,
  );
  checkHeldCrossing(points, [0, 1, 2, 3, 4, 5, 4, 3, 6], 0.001, 1);
});

/** An immovable support restores each attempted correction to the supplied pose. */
function checkHeldCrossing(points: Float64Array, faces: number[], thickness: number, count: number): void {
  const prepared = prepareGarmentClearance({
    support: {
      wearer: { positions: [], indices: [], joints: {} }, clearance: thickness,
      fabric: { id: "sheet", density: 0.2, thickness, warp: 80, weft: 40, shear: 5, bending: 0.002, damping: 0, friction: 0.5 },
    },
    under: [], indices: faces, count: points.length / 3,
  });
  assert.ok(prepared.success);
  const checked = prepared.value(points) ?? [];
  const crossings = checked.filter(({ reason }) => reason.includes("go through each other in"));
  assert.deepEqual(crossings.map(({ value }) => value), count ? [[0, count]] : []);
  const laid = points.slice();
  const first: number[] = [];
  const crossed = untangleGarmentStart({
    points, faces, thickness, clear: () => points.set(laid), begins: (n) => first.push(n),
  });
  assert.deepEqual(first, [crossed.length]);
  assert.deepEqual(points, laid);
  assert.equal(crossed.length > 0, count > 0, `clearance found ${count} crossings at ${laid}`);
}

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

test("Rank #3: sparse round 0 dynamic frontier visits later neighbors in the same pass and earlier ones next pass", () => {
  // Three chained triangles (edge 0.006 <= SPLIT * gap = 0.008 -> maxDepth = 0) sharing vertices 2 and 4:
  // Face 0: [0, 1, 2], Face 1: [2, 3, 4], Face 2: [4, 5, 6].
  const faces: number[] = [0, 1, 2, 2, 3, 4, 4, 5, 6];
  const makePoints = (): (GarmentPoint | null)[] => [
    [0.0, 0.0, 0.02],
    [0.0, 0.003, 0.02],
    [0.006, 0.0, 0.02],
    [0.006, 0.003, 0.02],
    [0.012, 0.0, 0.02],
    [0.012, 0.003, 0.02],
    [0.018, 0.0, 0.02],
  ];
  // Surface pushes face centroids (at z < 0.022) up in +Z, while corners at y = 0 / 0.003 stay clear.
  const makeChainSurface = (visitedFaces: number[]) => (point: GarmentPoint) => {
    const isCorner: boolean = point[1] === 0 || point[1] === 0.003;
    if (!isCorner) {
      const faceIdx: number = point[0] < 0.005 ? 0 : point[0] < 0.011 ? 1 : 2;
      if (visitedFaces.length === 0 || visitedFaces[visitedFaces.length - 1] !== faceIdx)
        visitedFaces.push(faceIdx);
      const lift: boolean = point[2] < 0.022;
      return {
        gap: lift ? -0.002 : 0.05,
        at: [point[0], point[1], 0.022] as GarmentPoint,
        normal: [0, 0, 1] as GarmentPoint,
        out: [0, 0, 1] as GarmentPoint,
      };
    }
    return {
      gap: 0.05,
      at: [point[0], point[1], 0] as GarmentPoint,
      normal: [0, 0, 1] as GarmentPoint,
      out: [0, 0, 1] as GarmentPoint,
    };
  };

  // Forward chain: starting at vertex 0 activates face 0 -> moves vertex 2 -> visits face 1 in SAME round 0
  // -> moves vertex 4 -> visits face 2 in SAME round 0 (round 0 visits [0, 1, 2], then round 1 rechecks [0, 1, 2]).
  const forwardVisits: number[] = [];
  const forwardPoints = makePoints();
  clearGarmentStart(forwardPoints, faces, [makeChainSurface(forwardVisits)], 0.002, new Set([0]));
  assert.deepEqual(forwardVisits, [0, 1, 2, 0, 1, 2]);

  // Reverse chain: starting at vertex 6 activates face 2 -> moves vertex 4 -> earlier neighbor face 1 waits for round 1!
  // Round 0: [2], Round 1: [1, 2], Round 2: [0, 1, 2], Round 3: [0, 1].
  const reverseVisits: number[] = [];
  const reversePoints = makePoints();
  clearGarmentStart(reversePoints, faces, [makeChainSurface(reverseVisits)], 0.002, new Set([6]));
  assert.deepEqual(reverseVisits, [2, 1, 2, 0, 1, 2, 0, 1]);
  for (const pt of reversePoints) assert.ok(pt![2] > 0.022);
});

test("deferred winding resolves a deeper contender once and skips smaller negative readings", () => {
  // The first centroid lies at x = 1/12. It either faces the upper face
  // or is nearer the left wall, so a later interior point wins instead.
  for (const left of [0.01, 0.081]) {
    const depth = 0.014;
    const surface = prepareGarmentDistance(box(
      [left + 0.125, 0.135, -depth], [0.125, 0.125, 2 * depth],
    ), false);
    const pts: GarmentPoint[] = [[0, 0, 0], [0.25, 0, 0], [0, 0.25, 0]];
    const eager = pts.slice();
    let smaller = 0;
    let unnecessary = 0;
    let deepest = 0;
    let earlier = 0;
    const observed = Object.assign((p: GarmentPoint) => surface(p), {
      [garmentProbe]: (p: GarmentPoint) => {
        const raw = surface[garmentProbe]!(p);
        if (p[2] !== 0 || raw.signedDistance >= 0) return raw;
        const shallower = raw.distance < depth - 1e-12;
        const dominated = deepest > 0 && shallower;
        if (dominated) ++smaller;
        return {
          ...raw,
          resolveGap() {
            if (dominated) ++unnecessary;
            else if (shallower) ++earlier;
            else ++deepest;
            return raw.resolveGap();
          },
        };
      },
    });
    clearGarmentStart(pts, [0, 1, 2], [observed], 0.004, new Set([0]));
    clearGarmentStart(eager, [0, 1, 2], [(p) => surface(p)], 0.004, new Set([0]));
    assert.deepEqual(pts, eager);
    assert.ok(pts.some((point) => point[2] > depth));
    assert.equal(earlier > 0, left === 0.081);
    assert.equal(deepest, 1);
    assert.ok(smaller >= 100, String(smaller));
    assert.equal(unnecessary, 0);
  }

  // Bit-exact parity against eager (non-deferred) nearest on closed box and open sheet.
  for (const open of [false, true] as const) {
    const surface = prepareGarmentDistance(box([0, 0, 0], [0.02, 0.02, 0.2]), open);
    const eager = (p: GarmentPoint) => surface(p);
    const ptsDeferred: (GarmentPoint | null)[] = [[-0.05, 0.015, 0], [0.05, 0.015, 0], [0.05, 0.015, 0.05]];
    const ptsEager: (GarmentPoint | null)[] = [[-0.05, 0.015, 0], [0.05, 0.015, 0], [0.05, 0.015, 0.05]];
    clearGarmentStart(ptsDeferred, [0, 1, 2], [surface], 0.002);
    clearGarmentStart(ptsEager, [0, 1, 2], [eager], 0.002);
    for (let i: number = 0; i < ptsDeferred.length; ++i)
      for (let k: number = 0; k < 3; ++k)
        assert.equal(Object.is(ptsDeferred[i]![k], ptsEager[i]![k]), true);
  }
});
