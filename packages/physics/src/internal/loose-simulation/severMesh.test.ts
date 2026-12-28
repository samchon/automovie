import type { IAutoMovieRigLooseSheet, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMesh } from "./ILooseMesh";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseState } from "./ILooseState";
import { createMesh } from "./createMesh";
import { crossSheet } from "./crossSheet";
import { followEdges } from "./followEdges";
import { labelPieces } from "./labelPieces";
import { pierceCell } from "./pierceCell";
import { prepareSheet } from "./prepareSheet";
import { severMesh } from "./severMesh";
import { tearMatters } from "./tearMatters";
import { tearSheet } from "./tearSheet";

describe("A sheet that is parted", (): void => {
  const CELLS: number = 4;
  /** A square of one metre in the plane of x and y. */
  function prepare(): ILooseSheet {
    const rest: number[] = [];
    const triangles: number[] = [];
    for (let row: number = 0; row <= CELLS; ++row) for (let column: number = 0; column <= CELLS; ++column) rest.push(column / CELLS, row / CELLS, 0);
    for (let row: number = 0; row < CELLS; ++row)
      for (let column: number = 0; column < CELLS; ++column) {
        const [a, b, c, d]: readonly number[] = [0, 1, CELLS + 1, CELLS + 2].map((step) => row * (CELLS + 1) + column + step);
        triangles.push(a, b, c, b, d, c);
      }
    const declared: IAutoMovieRigLooseSheet = {
      type: "sheet", id: "cloth", material: "linen", triangles: Uint32Array.from(triangles), rest: Float64Array.from(rest), fixed: [], thickness: 0.001, density: 0.2, stretch: 5000, shear: 2500, bend: 1e-5,
    };
    const mesh: ILooseMesh = createMesh(declared);
    return prepareSheet(createFindingReport("test"), { index: 0, part: { body: 0, link: null, loose: 0 }, declared, materials: [{ id: declared.material, material: null }], first: 0, count: mesh.count, radius: 0.0005, mesh, rest: declared.rest }, declared);
  }
  /** Area of each piece that hangs together, from the least to the greatest. */
  function measure({ cells, count, points, weights }: ILooseMesh, rest: Float64Array): number[] {
    const labels: readonly number[] = labelPieces(cells, 3, count);
    const sums: Map<number, number> = new Map();
    for (let at: number = 0; at < cells.length; at += 3) {
      const [[ax, ay], [bx, by], [cx, cy]] = [0, 1, 2].map((k) => [0, 1].map((axis) => [0, 1, 2].reduce((sum, from) => sum + weights[3 * cells[at + k] + from] * rest[3 * points[3 * cells[at + k] + from] + axis], 0)));
      const area: number = ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / 2;
      assert.ok(area > 0, "no triangle is turned over");
      sums.set(labels[cells[at]], (sums.get(labels[cells[at]]) ?? 0) + area);
    }
    return [...sums.values()].sort((a, b) => a - b);
  }
  function near(found: readonly number[], wanted: readonly number[], what: string): void {
    assert.equal(found.length, wanted.length, `${what}: ${found.join()}`);
    for (const [k, value] of wanted.entries()) assert.ok(Math.abs(found[k] - value) < 1e-9, `${what}: ${found.join()} instead of ${wanted.join()}`);
  }

  test("a line from side to side leaves two parts, and one that ends inside leaves one", (): void => {
    const sheet: ILooseSheet = prepare();
    for (const [end, areas] of [[1.2, [0.3, 0.7]], [0.6, [1]]] as const) {
      // It lies a little above the sheet, whose nearest places count.
      const cuts = crossSheet(sheet.mesh, sheet.rest, { type: "cut", statement: 2, part: sheet.part, path: Float64Array.of(-0.2, 0.3, 0.01, end, 0.3, 0.01), seconds: Float64Array.of(0, end + 0.2) });
      const waiting = severMesh(sheet, cuts, -1);
      assert.ok(waiting);
      near(measure(waiting.change.mesh, sheet.rest), [1], "before its second");
      assert.deepEqual([waiting.change.copies.length, waiting.parted.length], [0, 0]);
      const parted = severMesh({ ...sheet, mesh: waiting.change.mesh }, [], 10);
      assert.ok(parted);
      near(measure(parted.change.mesh, sheet.rest), areas, `a line up to ${end}`);
      assert.ok(parted.change.copies.length > 0);
      assert.deepEqual(parted.parted.map(({ statement }) => statement), [2]);
      assert.deepEqual(parted.change.mesh.parted, [2]);
    }
  });

  test("an edge that goes through in many steps cuts from side to side", (): void => {
    const sheet: ILooseSheet = prepare();
    function curve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[], rates: readonly number[]): IAutoMovieStagedCurve {
      return { kind, width: values.length as 3 | 4, times: Float64Array.of(0, 1), coefficients: Float64Array.from(values.flatMap((value, k) => [value, rates[k], 0, 0])) };
    }
    const edge: AutoMoviePhysicsLooseSimulation.IEdge = {
      type: "edge", statement: 3, part: sheet.part, from: { x: 0, y: 0, z: -0.1 }, to: { x: 0, y: 0, z: 0.1 }, during: { start: 0, end: 1 },
      move: { place: curve("place", [-0.1, 0.33, 0], [1.2, 0.05, 0]), attitude: curve("attitude", [0, 0, 0, 1], [0, 0, 0, 0]) },
    };
    let own: ILooseSheet = sheet;
    let entries: NonNullable<ILooseState["swept"]>["entries"] = [];
    const STEPS: number = 37;
    for (let step: number = 0; step < STEPS; ++step) {
      const one = { matters: [own], props: { changes: [edge] } } as unknown as ILooseCase;
      const state = { places: own.rest, swept: { entries } } as unknown as ILooseState;
      const found = followEdges(one, own.rest, state, step / STEPS, (step + 1) / STEPS);
      ({ entries } = found);
      const severed = severMesh(own, found.cuts[0], (step + 1) / STEPS);
      if (!severed) continue;
      const { mesh, points, weights } = severed.change;
      const rest: Float64Array = Float64Array.from({ length: 3 * mesh.count }, (_, k) => [0, 1, 2].reduce((sum, from) => sum + weights[3 * Math.floor(k / 3) + from] * own.rest[3 * points[3 * Math.floor(k / 3) + from] + (k % 3)], 0));
      own = { ...own, mesh, count: mesh.count, rest };
      entries = found.settle({ one: { ...one, matters: [own] }, state: { ...state, places: rest }, changes: [severed.change], cuts: [], growth: { points, weights, pieces: new Uint32Array(0) } });
    }
    // The edge meets the borders at the heights 0.33 + 0.05 / 12 and 0.33 + 0.55 / 12.
    near(measure(own.mesh, sheet.rest), [0.355, 0.645], "both parts");
    assert.deepEqual(own.mesh.parted, [3]);
  });

  test("it tears across the pull where it is drawn farther than it bears, and from the tip on", (): void => {
    const sheet: ILooseSheet = prepare();
    const drawn: Float64Array = sheet.rest.map((value, k) => (k % 3 === 0 ? 1.2 * value : value));
    assert.equal(tearSheet(sheet, drawn, 0.21, 1), null);
    const tear = tearSheet(sheet, drawn, 0.19, 1);
    assert.ok(tear && "place" in tear.from && "place" in tear.to);
    assert.equal(tear.statement, -1);
    assert.ok(Math.abs(tear.from.place[0] - tear.to.place[0]) < 1e-9 && Math.abs(tear.from.place[1] - tear.to.place[1]) > 0.1);
    // Turned as a whole it is not drawn at all.
    assert.equal(tearSheet(sheet, sheet.rest.map((_, k) => sheet.rest[k - (k % 3) + [1, 2, 0][k % 3]]), 1e-6, 1), null);
  });

  test("a line through a triangle tells its weights and its share, also on the way beside it", (): void => {
    const places: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0);
    const inside = pierceCell(places, [0, 1, 2], [[0.2, 0.3, 1], [0.2, 0.3, -3]]);
    near([...inside.weights, inside.share], [0.5, 0.2, 0.3, 0.25], "inside");
    near(pierceCell(places, [0, 1, 2], [[1, 1, 1], [1, 1, 3]]).weights, [-1, 1, 1], "beside");
  });

  test("tearMatters computes sheet strains once per step instead of twice (W3)", (): void => {
    const sheet: ILooseSheet = prepare();
    let slopeReads: number = 0;
    const trackedSlopes: Float64Array = new Proxy(sheet.slopes, {
      get(target, prop) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++slopeReads;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    const trackedSheet: ILooseSheet = {
      ...sheet,
      slopes: trackedSlopes,
      declared: { ...sheet.declared, breaks: 0.19 },
    };
    const drawn: Float64Array = sheet.rest.map((value, k) => (k % 3 === 0 ? 1.2 * value : value));
    // Calibrate one single strainSheet pass + 6 reads for the tearing cell's rates.
    slopeReads = 0;
    const expected = tearSheet(trackedSheet, drawn, 0.19, 1);
    const onePassReads: number = slopeReads;
    assert.ok(expected !== null);

    slopeReads = 0;
    const one = {
      matters: [trackedSheet],
      props: { changes: [] },
    } as unknown as ILooseCase;
    const [cuts] = tearMatters(one, { places: drawn, bases: sheet.rest }, 1);
    assert.equal(cuts!.length, 1);
    assert.deepEqual(cuts![0], expected);
    // tearMatters passes strains directly to tearSheet: 1 strainSheet pass, not 2 (which would be ~2 * onePassReads).
    assert.equal(
      slopeReads,
      onePassReads,
      `expected ${onePassReads} slope reads (1 strainSheet pass), got ${slopeReads}`,
    );
  });
});
