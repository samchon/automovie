import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartMap,
  IAutoMovieRecoveryError,
} from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { settleRecoveryInput } from "../operation-settings/settleRecoveryInput";

/**
 * Parameterizes a chart with a positive Laplacian and fixed unit-square
 * anchors.
 *
 * Anchor every connected component. Exhaustion can return unqualified
 * coordinates with residual and triangle diagnostics.
 */
export function parameterizeRecoveryChart(
  input: IAutoMovieRecoveryChartMap.IInput,
): IAutoMovieResult<IAutoMovieRecoveryChartMap.IResult, IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryChartMap.IResult | null> {
  return settleRecoveryInput(input, ["tolerance", "maxIterations"], parameterize, {
    // In the unit square and not in metres: a thousandth of a side.
    tolerance: { above: 0, assumed: 0.001 },
  });
}

function parameterize(
  input: IAutoMovieRecoveryChartMap.IInput,
): IAutoMovieResult<IAutoMovieRecoveryChartMap.IResult, IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryChartMap.IResult | null> {
  function refuse(
    path: string,
    value: unknown,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return refuseRecoveryAdmission(
      path,
      value,
      "A noncollapsed private chart with every component anchored and oriented in the unit square.",
      reason,
      "Correct the named source chart, anchors or parameterization limits.",
    );
  }
  if (
    input.vertices < 3 ||
    input.vertices > 0x7fffffff ||
    !input.triangles.length
  )
    return refuse(
      "$input",
      { vertices: input.vertices, triangles: input.triangles.length },
      "A nonempty private chart is required",
    );
  const adjacency: Set<number>[] = Array.from(
    { length: input.vertices },
    (): Set<number> => new Set(),
  );
  for (const [index, triangle] of input.triangles.entries()) {
    if (new Set(triangle).size !== 3)
      return refuse(
        `$input.triangles[${index}]`, triangle,
        "Private chart triangles need three distinct addresses",
      );
    for (let k: number = 0; k < 3; k++) {
      const a: number = triangle[k]!,
        b: number = triangle[(k + 1) % 3]!;
      if (a < 0 || a >= input.vertices || b < 0 || b >= input.vertices)
        return refuse(`$input.triangles[${index}]`, triangle, "Private chart triangle addresses are invalid");
      adjacency[a]!.add(b);
      adjacency[b]!.add(a);
    }
  }
  const fixed: Map<number, [number, number]> = new Map();
  for (const [index, value] of input.fixed.entries()) {
    if (
      value.vertex < 0 ||
      value.vertex >= input.vertices ||
      fixed.has(value.vertex) ||
      value.u < 0 ||
      value.u > 1 ||
      value.v < 0 ||
      value.v > 1
    )
      return refuse(
        `$input.fixed[${index}]`, value,
        "Unique unit-square fixed chart coordinates are required",
      );
    fixed.set(value.vertex, [value.u, value.v]);
  }
  const visited: Set<number> = new Set();
  for (let start: number = 0; start < input.vertices; start++)
    if (!visited.has(start)) {
      const queue: number[] = [start];
      visited.add(start);
      let anchored: boolean = false;
      for (let i: number = 0; i < queue.length; i++) {
        const vertex: number = queue[i]!;
        anchored ||= fixed.has(vertex);
        for (const neighbor of adjacency[vertex]!)
          if (!visited.has(neighbor)) {
            visited.add(neighbor);
            queue.push(neighbor);
          }
      }
      if (!anchored)
        return refuse(
          "$input.fixed", queue,
          "Every private chart component must reach a fixed boundary or guide",
        );
    }
  const free: number[] = [],
    slots: Int32Array = new Int32Array(input.vertices).fill(-1);
  for (let i: number = 0; i < input.vertices; i++)
    if (!fixed.has(i)) {
      slots[i] = free.length;
      free.push(i);
    }
  const parameters: [number, number][] = Array.from(
    { length: input.vertices },
    (_: unknown, i: number): [number, number] => fixed.get(i) ?? [0, 0],
  );
  // Both coordinates use the same rows, in the insertion order of each
  // adjacency set. Only their residuals, search directions and stops differ.
  const degree: Float64Array = new Float64Array(free.length);
  const offsets: number[] = [0];
  const columns: number[] = [];
  interface Axis {
    residual: Float64Array;
    direction: Float64Array;
    applied: Float64Array;
    product: number;
    open: boolean;
    failed: boolean;
  }
  function axis(): Axis {
    return {
      residual: new Float64Array(free.length),
      direction: new Float64Array(free.length),
      applied: new Float64Array(free.length),
      product: 0,
      open: false,
      failed: false,
    };
  }
  const u: Axis = axis(), v: Axis = axis();
  const axes: Axis[] = [u, v];
  for (const [i, vertex] of free.entries()) {
    degree[i] = adjacency[vertex]!.size;
    for (const neighbor of adjacency[vertex]!) {
      const slot: number = slots[neighbor]!;
      if (slot >= 0) columns.push(slot);
      else {
        const anchor: [number, number] = fixed.get(neighbor)!;
        u.residual[i] += anchor[0];
        v.residual[i] += anchor[1];
      }
    }
    offsets.push(columns.length);
    for (const state of axes) {
      const rhs: number = state.residual[i]!;
      state.direction[i] = rhs / degree[i]!;
      state.product += rhs * state.direction[i]!;
      state.open ||= Math.abs(rhs) > input.tolerance;
    }
  }
  const iterations: [number, number] = [0, 0],
    diagnostics: string[] = [];
  function step(state: Axis, coordinate: 0 | 1): void {
    if (!state.open) return;
    let denominator: number = 0;
    for (let i: number = 0; i < free.length; i++)
      denominator += state.direction[i]! * state.applied[i]!;
    state.open = false;
    if (
      denominator <= 0 ||
      denominator === Infinity ||
      Math.abs(state.product) === Infinity
    ) {
      state.failed = true;
      return;
    }
    const alpha: number = state.product / denominator;
    let next: number = 0;
    for (let i: number = 0; i < free.length; i++) {
      parameters[free[i]!]![coordinate] += alpha * state.direction[i]!;
      state.residual[i] -= alpha * state.applied[i]!;
      const rest: number = state.residual[i]!;
      state.open ||= Math.abs(rest) > input.tolerance;
      // The matrix product is dead after this row. Use its slot for M⁻¹r.
      state.applied[i] = rest / degree[i]!;
      next += rest * state.applied[i]!;
    }
    const beta: number = next / state.product;
    if (state.open)
      for (let i: number = 0; i < free.length; i++)
        state.direction[i] = state.applied[i]! + beta * state.direction[i]!;
    state.product = next;
    iterations[coordinate]++;
  }
  for (
    let round: number = 0;
    round < input.maxIterations && (u.open || v.open);
    round++
  ) {
    for (let i: number = 0; i < free.length; i++) {
      let a: number = u.open ? degree[i]! * u.direction[i]! : 0;
      let b: number = v.open ? degree[i]! * v.direction[i]! : 0;
      for (let j: number = offsets[i]!; j < offsets[i + 1]!; j++) {
        const index: number = columns[j]!;
        if (u.open) a -= u.direction[index]!;
        if (v.open) b -= v.direction[index]!;
      }
      if (u.open) u.applied[i] = a;
      if (v.open) v.applied[i] = b;
    }
    step(u, 0);
    step(v, 1);
  }
  for (const [coordinate, state] of axes.entries())
    if (state.failed)
      diagnostics.push(`Unresolved harmonic arithmetic in coordinate ${coordinate}`);
  let residual: number = 0;
  for (const vertex of free)
    for (let k: number = 0; k < 2; k++) {
      let value: number = adjacency[vertex]!.size * parameters[vertex]![k]!;
      for (const neighbor of adjacency[vertex]!)
        value -= parameters[neighbor]![k]!;
      residual = Math.max(residual, Math.abs(value));
    }
  const failedTriangles: number[] = [];
  input.triangles.forEach(
    (triangle: readonly [number, number, number], i: number): void => {
      const a: [number, number] = parameters[triangle[0]]!,
        b: [number, number] = parameters[triangle[1]]!,
        c: [number, number] = parameters[triangle[2]]!;
      const area: number =
        (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      if (area <= 0 || area === Infinity) failedTriangles.push(i);
    },
  );
  const inRange: boolean = parameters.every((p: [number, number]): boolean =>
    p.every((x: number): boolean => x >= 0 && x <= 1),
  );
  if (!inRange)
    diagnostics.push(
      "Harmonic coordinates are outside the declared square or overflowed",
    );
  if (residual > input.tolerance)
    diagnostics.push(
      "The original harmonic equations exceed their residual tolerance",
    );
  if (failedTriangles.length)
    diagnostics.push(
      `${failedTriangles.length} private chart triangles have unresolved parameter orientation`,
    );
  const value: IAutoMovieRecoveryChartMap.IResult = {
    parameters,
    qualified:
      inRange &&
      residual <= input.tolerance &&
      failedTriangles.length === 0 &&
      diagnostics.length === 0,
    iterations,
    residual,
    failedTriangles,
    diagnostics,
  };
  return value.qualified
    ? { success: true, value }
    : {
        ...refuse(
          "$input.triangles",
          { residual, tolerance: input.tolerance, failedTriangles },
          `Unqualified private harmonic chart: ${diagnostics.join("; ")}`,
        ),
        value,
      };
}
