import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieRecoveryChartMap } from "../contracts";
import { parameterizeRecoveryChart } from "./parameterizeRecoveryChart";

const square: IAutoMovieRecoveryChartMap.IInput = {
  vertices: 6,
  triangles: [
    [0, 1, 4],
    [0, 4, 3],
    [3, 4, 5],
    [3, 5, 2],
    [4, 1, 5],
    [1, 2, 5],
  ],
  fixed: [
    { vertex: 0, u: 0, v: 0 },
    { vertex: 1, u: 1, v: 0 },
    { vertex: 2, u: 1, v: 1 },
    { vertex: 3, u: 0, v: 1 },
  ],
  tolerance: 1e-12,
  maxIterations: 10,
};


test("solves a harmonic coordinate pair in original vertex order", (): void => {
  const result = parameterizeRecoveryChart(square);
  assert.ok(result.success);
  const harmonic = result.value;
  assert.equal(
    harmonic.qualified &&
      harmonic.residual <= square.tolerance &&
      harmonic.parameters[4].every((value) => nclose(value, 2 / 5, 1e-6)) &&
      harmonic.parameters[5].every((value) => nclose(value, 3 / 5, 1e-6)),
    true,
    "free UVs solve the coupled original Laplacian",
  );
  assert.deepStrictEqual(
    harmonic.parameters.slice(0, 4),
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    "source-order anchor coordinates",
  );
});

test("stops each harmonic axis independently on a shared chart", (): void => {
  // The constant coordinate has either a zero right side or one eigenmode.
  // The other still needs both modes. The resulting collapsed chart is reported.
  for (const coord of ["u", "v"] as const)
    for (const value of [0, 0.5]) {
      const result = parameterizeRecoveryChart({
        ...square,
        fixed: square.fixed.map((item) => ({ ...item, [coord]: value })),
      });
      assert.ok(!result.success && result.value !== null);
      const axis: number = coord === "u" ? 0 : 1;
      assert.equal(result.value.iterations[axis], value === 0 ? 0 : 1);
      assert.equal(result.value.iterations[1 - axis], 2);
      assert.deepEqual(result.value.failedTriangles, [0, 1, 2, 3, 4, 5]);
      assert.ok(result.value.residual <= square.tolerance);
      for (const [i, target] of [0.4, 0.6].entries()) {
        const point: readonly [number, number] = result.value.parameters[i + 4]!;
        assert.equal(point[axis], value);
        assert.ok(nclose(point[1 - axis]!, target, 1e-12));
      }
    }
});

test("records a truncated solve and original reversed-triangle addresses", (): void => {
  const limited = parameterizeRecoveryChart({ ...square, maxIterations: 1 });
  assert.ok(!limited.success && limited.value !== null);
  const limitedMap = limited.value;
  assert.deepStrictEqual(
    limitedMap.iterations,
    [1, 1],
    "map budget counts by axis",
  );
  assert.equal(
    !limitedMap.qualified &&
      nclose(limitedMap.residual, 3 / 8, 1e-6) &&
      limitedMap.failedTriangles.length === 0,
    true,
    "one map step retains valid coordinates with unresolved equations",
  );
  const reflected = parameterizeRecoveryChart({
    ...square,
    triangles: square.triangles.map(([a, b, c]): [number, number, number] => [
      a,
      c,
      b,
    ]),
  });
  assert.ok(!reflected.success && reflected.value !== null);
  const reversed = reflected.value;
  assert.deepStrictEqual(
    reversed.failedTriangles,
    [0, 1, 2, 3, 4, 5],
    "reversed map keeps original failed triangle addresses",
  );
  assert.equal(
    reversed.qualified,
    false,
    "reversed map remains an unqualified result",
  );
});

test("solves with an assumed tolerance or cap where the given one has no meaning", (): void => {
  const cases: readonly [Partial<IAutoMovieRecoveryChartMap.IInput>, string][] = [
    [{ tolerance: 0 }, "$input.tolerance"],
    [{ maxIterations: 0 }, "$input.maxIterations"],
  ];
  for (const [edit, path] of cases) {
    const result = parameterizeRecoveryChart({ ...square, ...edit });
    assert.ok(!result.success && result.value !== null);
    assert.ok(result.value.qualified);
    assert.deepEqual(result.errors.map((finding) => finding.path), [path]);
  }
});

test("refuses invalid anchors and source incidence", (): void => {
  const mapRefusals: [
    string,
    Partial<IAutoMovieRecoveryChartMap.IInput>,
    string,
  ][] = [
    ["two vertices", { vertices: 2 }, "nonempty private chart"],
    [
      "outside triangle address",
      { triangles: [[0, 1, 6]] },
      "triangle addresses are invalid",
    ],
    [
      "repeated triangle address",
      { triangles: [[0, 1, 1]] },
      "three distinct addresses",
    ],
    [
      "outside anchor address",
      { fixed: [{ vertex: 6, u: 0, v: 0 }] },
      "unit-square fixed chart coordinates",
    ],
    [
      "anchor outside the unit square",
      { fixed: [{ vertex: 0, u: 2, v: 0 }] },
      "unit-square fixed chart coordinates",
    ],
    ["missing connected anchor", { fixed: [] }, "fixed boundary or guide"],
  ];
  for (const [name, edit, reason] of mapRefusals) {
    const result = parameterizeRecoveryChart({ ...square, ...edit });
    assert.ok(!result.success, name);
    assert.equal(result.value, null, name);
    assert.ok(result.errors[0]?.reason.includes(reason), name);
  }
});

test("keeps fixed and free UV ownership when incidence and anchor order change", (): void => {
  // Each free vertex has four neighbours. Solving 4a - b = 1 and
  // 4b - a = 2 gives a = 2/5 and b = 3/5 on each axis.
  const reordered = parameterizeRecoveryChart({
    ...square,
    triangles: [...square.triangles].reverse().map(([a, b, c]) => [b, c, a]),
    fixed: [...square.fixed].reverse(),
  });
  assert.ok(reordered.success);
  const permuted = reordered.value;
  assert.ok(permuted.qualified);
  assert.deepEqual(permuted.failedTriangles, []);
  assert.ok(permuted.parameters[4].every((value) => nclose(value, 2 / 5, 1e-12)));
  assert.ok(permuted.parameters[5].every((value) => nclose(value, 3 / 5, 1e-12)));
});

test("reports only the reflected component of a mixed chart and separates tiny area from zero", (): void => {
  // Two disjoint squares with the same anchors; the second component is reflected.
  const reflected = square.triangles.map(([a, b, c]): [number, number, number] => [a + 6, c + 6, b + 6]);
  const mixed = parameterizeRecoveryChart({
    ...square,
    vertices: 12,
    triangles: [...square.triangles, ...reflected],
    fixed: [
      ...square.fixed,
      ...square.fixed.map((item) => ({ ...item, vertex: item.vertex + 6 })),
    ],
  });
  assert.ok(!mixed.success && mixed.value !== null);
  assert.deepEqual(mixed.value.failedTriangles, [6, 7, 8, 9, 10, 11]);
  assert.equal(mixed.value.qualified, false);
  assert.ok(mixed.value.residual <= square.tolerance);
  // A fixed triangle with a tiny positive area passes; an exactly zero area fails.
  for (const [height, qualified, failed] of [[1e-9, true, []], [0, false, [0]]] as const) {
    const tiny = parameterizeRecoveryChart({
      vertices: 3,
      triangles: [[0, 1, 2]],
      fixed: [
        { vertex: 0, u: 0, v: 0 },
        { vertex: 1, u: 1, v: 0 },
        { vertex: 2, u: 0.5, v: height },
      ],
      tolerance: 1e-12,
      maxIterations: 10,
    });
    if (qualified) {
      assert.ok(tiny.success && tiny.value !== null);
      assert.deepEqual(tiny.value.failedTriangles, failed);
      assert.equal(tiny.value.qualified, qualified);
    } else {
      assert.ok(!tiny.success && tiny.value !== null);
      assert.deepEqual(tiny.value.failedTriangles, failed);
      assert.equal(tiny.value.qualified, qualified);
    }
  }
});
