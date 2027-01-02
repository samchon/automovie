import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { chooseSheetOrder } from "./chooseSheetOrder";
import { orderSheet } from "./orderSheet";
import { prepareSheetFactor } from "./prepareSheetFactor";

describe("chooseSheetOrder", (): void => {
  /** Build upper-triangular CSR (columns scaled by 3, node <= other) and full block values for an undirected graph. */
  function buildUpperCsr(
    count: number,
    edges: readonly (readonly [number, number])[],
  ): { readonly rows: Int32Array; readonly columns: Int32Array; readonly blocks: Float64Array } {
    const adj: Set<number>[] = Array.from({ length: count }, (_, i) => new Set([i]));
    const degrees: Int32Array = new Int32Array(count);
    for (const [a, b] of edges) {
      if (a === b) continue;
      const lo: number = a < b ? a : b;
      const hi: number = a < b ? b : a;
      if (!adj[lo]!.has(hi)) {
        adj[lo]!.add(hi);
        ++degrees[lo]!;
        ++degrees[hi]!;
      }
    }
    const rows: Int32Array = new Int32Array(count + 1);
    const cols: number[] = [];
    const vals: number[] = [];
    for (let node: number = 0; node < count; ++node) {
      rows[node] = cols.length;
      for (const other of [...adj[node]!].sort((a: number, b: number): number => a - b)) {
        cols.push(3 * other);
        const entry: number = other === node ? 1 + degrees[node]! : -1;
        vals.push(entry, 0, 0, 0, entry, 0, 0, 0, entry);
      }
    }
    rows[count] = cols.length;
    return { rows, columns: Int32Array.from(cols), blocks: Float64Array.from(vals) };
  }

  /** Build a triangulated sleeve with 2-ring bend-stencil connectivity (like prepareSheetLayout), with optional scrambling. */
  function buildTube(
    sides: number,
    rings: number,
    scramble: boolean,
  ): { readonly rows: Int32Array; readonly columns: Int32Array; readonly blocks: Float64Array } {
    const count: number = sides * rings;
    const map = (raw: number): number => (scramble ? (7 * raw) % count : raw);
    const vertex = (r: number, s: number): number => map(r * sides + ((s % sides) + sides) % sides);
    const triangles: (readonly [number, number, number])[] = [];
    for (let r: number = 0; r + 1 < rings; ++r) {
      for (let s: number = 0; s < sides; ++s) {
        triangles.push([vertex(r, s), vertex(r, s + 1), vertex(r + 1, s + 1)]);
        triangles.push([vertex(r, s), vertex(r + 1, s + 1), vertex(r + 1, s)]);
      }
    }
    // Map each undirected edge to the opposite vertices of its incident triangles.
    const edgeOpposites: Map<string, number[]> = new Map();
    for (const [a, b, c] of triangles) {
      for (const [u, v, opp] of [[a, b, c], [b, c, a], [c, a, b]] as const) {
        const key: string = u < v ? `${u}/${v}` : `${v}/${u}`;
        const list: number[] | undefined = edgeOpposites.get(key);
        if (list) list.push(opp);
        else edgeOpposites.set(key, [opp]);
      }
    }
    const edges: [number, number][] = [];
    for (const [a, b, c] of triangles) {
      const stencil: Set<number> = new Set([a, b, c]);
      for (const [u, v] of [[a, b], [b, c], [c, a]] as const) {
        const key: string = u < v ? `${u}/${v}` : `${v}/${u}`;
        for (const opp of edgeOpposites.get(key) ?? []) stencil.add(opp);
      }
      const nodes: number[] = [...stencil];
      for (let i: number = 0; i < nodes.length; ++i)
        for (let j: number = i + 1; j < nodes.length; ++j)
          edges.push([nodes[i]!, nodes[j]!]);
    }
    return buildUpperCsr(count, edges);
  }

  test("selects band-limited RCM over minimum degree on narrow sleeves and matches exact factorization", (): void => {
    const emptyTies = { count: 0, nodes: new Int32Array(0), blocks: new Float64Array(0) };
    for (const scramble of [false, true]) {
      const { rows, columns, blocks } = buildTube(12, 20, scramble);
      const count: number = rows.length - 1;
      const mdOrder: Int32Array = orderSheet(rows, columns);
      const chosenOrder: Int32Array = chooseSheetOrder(rows, columns);

      // Must be a valid permutation of 0..count-1.
      assert.deepEqual(
        [...chosenOrder].sort((a: number, b: number): number => a - b),
        Array.from({ length: count }, (_, i) => i),
      );

      const mdWork: number = prepareSheetFactor(rows, columns, mdOrder, true).lay(blocks, emptyTies);
      const chosenFactor = prepareSheetFactor(rows, columns, chosenOrder, true);
      const chosenWork: number = chosenFactor.lay(blocks, emptyTies);
      // RCM achieves strictly lower block-Cholesky factorization products than minimum degree on a 12-sided sleeve.
      assert.ok(chosenWork < mdWork, `scramble=${scramble}: chosenWork=${chosenWork} vs mdWork=${mdWork}`);

      // Verify exact linear solve parity.
      const rhs: Float64Array = Float64Array.from({ length: 3 * count }, () => 1);
      chosenFactor.solve(rhs);
      for (let k: number = 0; k < rhs.length; ++k)
        assert.ok(Math.abs(rhs[k]! - 1) < 1e-11, `solution drift at ${k}: ${rhs[k]}`);
    }
  });

  test("never exceeds minimum-degree factorization work on stars, paths, grids, and disconnected components", (): void => {
    const emptyTies = { count: 0, nodes: new Int32Array(0), blocks: new Float64Array(0) };
    const gridEdges: [number, number][] = [];
    for (let r: number = 0; r < 10; ++r) {
      for (let c: number = 0; c < 10; ++c) {
        const u: number = r * 10 + c;
        if (c + 1 < 10) gridEdges.push([u, u + 1]);
        if (r + 1 < 10) gridEdges.push([u, u + 10]);
      }
    }
    const cases: readonly { readonly count: number; readonly edges: readonly (readonly [number, number])[] }[] = [
      { count: 0, edges: [] },
      { count: 1, edges: [] },
      { count: 2, edges: [[0, 1]] },
      { count: 6, edges: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5]] },
      { count: 10, edges: [[0, 1], [1, 2], [2, 3], [6, 7], [7, 8]] },
      { count: 100, edges: gridEdges },
    ];
    for (const { count, edges } of cases) {
      const { rows, columns, blocks } = buildUpperCsr(count, edges);
      const mdOrder: Int32Array = orderSheet(rows, columns);
      const chosenOrder: Int32Array = chooseSheetOrder(rows, columns);
      assert.deepEqual(
        [...chosenOrder].sort((a: number, b: number): number => a - b),
        Array.from({ length: count }, (_, i) => i),
      );
      if (count === 0) continue;
      const mdWork: number = prepareSheetFactor(rows, columns, mdOrder, true).lay(blocks, emptyTies);
      const chosenWork: number = prepareSheetFactor(rows, columns, chosenOrder, true).lay(blocks, emptyTies);
      assert.ok(chosenWork <= mdWork, `count=${count}: chosenWork=${chosenWork} > mdWork=${mdWork}`);
    }
  });
});
