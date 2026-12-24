import type { IAutoMovieRigLooseVolume, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseMesh } from "./ILooseMesh";
import type { ILooseTension } from "./ILooseTension";
import type { ILooseVolume } from "./ILooseVolume";
import type { IMeshChange } from "./IMeshChange";
import type { IMeshDivision } from "./IMeshDivision";
import { blendPoints } from "./blendPoints";
import { createMesh } from "./createMesh";
import { faceInto } from "./faceInto";
import { labelPieces } from "./labelPieces";
import { layLines } from "./layLines";
import { packMesh } from "./packMesh";
import { prepareVolume } from "./prepareVolume";
import { severMesh } from "./severMesh";
import { startDivision } from "./startDivision";
import { strainVolume } from "./strainVolume";
import { sweepStrip } from "./sweepStrip";
import { tearVolume } from "./tearVolume";
import { tearWeaker } from "./tearWeaker";
import { unpackMesh } from "./unpackMesh";

describe("A volume that is divided", (): void => {
  const CELLS: number = 3;
  const SIDE: number = CELLS + 1;
  /** The corners of a cube along each of its six ways from one corner to the one across. */
  const WAYS: readonly (readonly [number, number, number])[] = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

  /** A block of 0.6, 0.4 and 0.2 metres from the origin on. */
  function prepare(more: Partial<IAutoMovieRigLooseVolume> = {}): ILooseVolume {
    const rest: number[] = [];
    for (let z: number = 0; z < SIDE; ++z)
      for (let y: number = 0; y < SIDE; ++y)
        for (let x: number = 0; x < SIDE; ++x) rest.push((0.6 * x) / CELLS, (0.4 * y) / CELLS, (0.2 * z) / CELLS);
    const steps: readonly number[] = [1, SIDE, SIDE * SIDE];
    const tetrahedra: number[] = [];
    for (let z: number = 0; z < CELLS; ++z)
      for (let y: number = 0; y < CELLS; ++y)
        for (let x: number = 0; x < CELLS; ++x)
          for (const way of WAYS) {
            const corners: number[] = [x + SIDE * y + SIDE * SIDE * z];
            for (const axis of way) corners.push(corners[corners.length - 1] + steps[axis]);
            tetrahedra.push(...corners);
          }
    const declared: IAutoMovieRigLooseVolume = {
      type: "volume", id: "bread", material: "crumb", tetrahedra: Uint32Array.from(tetrahedra), rest: Float64Array.from(rest), fixed: [], density: 300, stiffness: 1000, contraction: 0.3, ...more,
    };
    const mesh: ILooseMesh = createMesh(declared);
    return prepareVolume(createFindingReport("test"), { index: 0, part: { body: 0, link: null, loose: 0 }, declared, materials: [{ id: declared.material, material: null }], first: 0, count: mesh.count, radius: 0.0001, mesh, rest: declared.rest }, declared);
  }
  /** The same volume with another mesh. */
  function go(volume: ILooseVolume, mesh: ILooseMesh): ILooseVolume {
    return prepareVolume(createFindingReport("test"), { ...volume, mesh, count: mesh.count, rest: blendPoints(mesh, volume.declared.rest) }, volume.volume);
  }
  /** Volume of each piece that hangs together, from the least to the greatest. */
  function measure({ mesh: { cells, count, parents }, sizes }: ILooseVolume): number[] {
    const labels: readonly number[] = labelPieces(cells, 4, count);
    const sums: Map<number, number> = new Map();
    for (let cell: number = 0; cell < parents.length; ++cell) sums.set(labels[cells[4 * cell]], (sums.get(labels[cells[4 * cell]]) ?? 0) + sizes[cell]);
    return [...sums.values()].sort((a, b) => a - b);
  }
  function near(found: readonly number[], wanted: readonly number[], what: string): void {
    assert.equal(found.length, wanted.length, `${what}: ${found.join()}`);
    for (const [k, value] of wanted.entries()) assert.ok(Math.abs(found[k] - value) < 1e-9, `${what}: ${found.join()} instead of ${wanted.join()}`);
  }
  function sweep(volume: ILooseVolume, places: readonly number[], into: IAutoMovieVector3, seconds: readonly number[]): { readonly count: number; readonly change: IMeshChange } {
    const division: IMeshDivision = startDivision(volume.mesh, volume.declared.rest);
    const count: number = sweepStrip(division, { statement: 4, path: Float64Array.from(places), seconds: Float64Array.from(seconds), into });
    return { count, change: division.finish() };
  }

  const DOWN: IAutoMovieVector3 = { x: 0, y: 0, z: -0.4 };

  test("a line that is led through it leaves two pieces, at its second and not before", (): void => {
    const volume: ILooseVolume = prepare();
    // Beside the points, along a layer of them, and slanting.
    for (const [from, to] of [[0.25, 0.25], [0.2, 0.2], [0.1, 0.35]] as const) {
      const { count, change } = sweep(volume, [from, -0.1, 0.3, to, 0.5, 0.3], DOWN, [1, 2]);
      assert.ok(count > 0);
      const divided: ILooseVolume = go(volume, change.mesh);
      near(measure(divided), [0.048], "before its second");
      assert.equal(severMesh(divided, [], 0.9), null);
      const parted = severMesh(divided, [], 2);
      assert.ok(parted);
      // The line goes over 0.6 metres, of which the block takes those from 0 to 0.4.
      const [low, high]: readonly number[] = [1, 5].map((step) => from + ((to - from) * step) / 6);
      const left: number = (0.4 * 0.2 * (low + high)) / 2;
      near(measure(go(volume, parted.change.mesh)), [left, 0.048 - left].sort((a, b) => a - b), `from ${from} to ${to}`);
      assert.deepEqual(parted.parted.map(({ statement }) => statement), [4]);
    }
  });

  test("a cut that ends inside opens as far as it goes and leaves one piece", (): void => {
    const volume: ILooseVolume = prepare();
    for (const [end, into] of [[0.25, DOWN], [0.5, { x: 0, y: 0, z: -0.2 }]] as const) {
      const { count, change } = sweep(volume, [0.25, -0.1, 0.3, 0.25, end, 0.3], into, [1, 2]);
      const parted = severMesh(go(volume, change.mesh), [], 2);
      assert.ok(count > 0 && parted);
      assert.ok(parted.change.copies.length > 0);
      near(measure(go(volume, parted.change.mesh)), [0.048], "one piece");
    }
  });

  test("a line with a corner, a closed one and two that cross part it as they go", (): void => {
    const volume: ILooseVolume = prepare();
    // The corner lies on a line of the mesh, so nothing is rounded off.
    const corner = severMesh(go(volume, sweep(volume, [0.2, -0.1, 0.3, 0.2, 0.4 / 3, 0.3, 0.7, 0.4 / 3, 0.3], DOWN, [0, 1, 2]).change.mesh), [], 2);
    assert.ok(corner);
    const small: number = (0.4 * 0.4 * 0.2) / 3;
    near(measure(go(volume, corner.change.mesh)), [small, 0.048 - small], "around a corner");
    const [a, b]: readonly number[] = [0.2, 0.4];
    const [c, d]: readonly number[] = [0.4 / 3, 0.8 / 3];
    const core = severMesh(go(volume, sweep(volume, [a, c, 0.3, b, c, 0.3, b, d, 0.3, a, d, 0.3, a, c, 0.3], DOWN, [0, 1, 2, 3, 4]).change.mesh), [], 4);
    assert.ok(core);
    const inner: number = (0.2 * 0.4 * 0.2) / 3;
    near(measure(go(volume, core.change.mesh)), [inner, 0.048 - inner], "a core");
    const division: IMeshDivision = startDivision(volume.mesh, volume.declared.rest);
    for (const path of [[0.25, -0.1, 0.3, 0.25, 0.5, 0.3], [-0.1, 0.2, 0.3, 0.7, 0.2, 0.3]]) sweepStrip(division, { statement: 4, path: Float64Array.from(path), seconds: Float64Array.of(0, 1), into: DOWN });
    const four = severMesh(go(volume, division.finish().mesh), [], 1);
    assert.ok(four);
    assert.equal(measure(go(volume, four.change.mesh)).length, 4);
  });

  test("a line that goes past it cuts nothing", (): void => {
    const { count, change } = sweep(prepare(), [0.25, 1, 0.3, 0.25, 2, 0.3], DOWN, [1, 2]);
    assert.deepEqual([count, change.mesh.sides, change.mesh.parents.length], [0, [], 6 * CELLS ** 3]);
  });

  test("a line without a way goes in at the nearest surface and through everything, which is told", (): void => {
    const volume: ILooseVolume = prepare();
    const path: Float64Array = Float64Array.of(0.25, 0, 0.21, 0.25, 0.4, 0.21);
    const { into } = faceInto(volume, { path });
    near([into.x, into.y, into.z], [0, 0, -0.2], "its way");
    const report = createFindingReport("test");
    const laid = layLines({ matters: [volume], props: { changes: [{ type: "cut", statement: 4, part: volume.part, path, seconds: Float64Array.of(1, 2) }] } as unknown as Parameters<typeof layLines>[0]["props"], report });
    assert.ok(laid?.[0]);
    assert.deepEqual(report.findings.map(({ kind }) => kind), ["missing"]);
    const parted = severMesh(go(volume, laid[0].mesh), [], 2);
    assert.ok(parted);
    near(measure(go(volume, parted.change.mesh)), [0.02, 0.028], "both pieces");
  });

  test("its faces come back from a memory", (): void => {
    const volume: ILooseVolume = prepare();
    const divided: ILooseVolume = go(volume, sweep(volume, [0.25, -0.1, 0.3, 0.25, 0.5, 0.3], DOWN, [1, 2]).change.mesh);
    assert.deepEqual(unpackMesh(Float64Array.from(packMesh(divided)))?.mesh, divided.mesh);
  });

  test("it tears along a weaker layer at once, and elsewhere face by face across the pull", (): void => {
    const layer: Uint32Array = Uint32Array.from(Array.from({ length: SIDE ** 3 }, (_, point) => point).filter((point) => point % SIDE === 1));
    const volume: ILooseVolume = prepare({ breaks: 0.4, weaker: [{ points: layer, breaks: 0.1 }] });
    const drawn: Float64Array = volume.rest.map((value, k) => (k % 3 === 0 ? 1.2 * value : value));
    const strains: ReadonlyMap<number, ILooseTension> = strainVolume(volume, drawn);
    for (const { strain, way } of strains.values()) near([strain, Math.abs(way[0])], [0.2, 1], "the strain");
    const cuts = tearWeaker(volume, strains, 1);
    const parted = severMesh(volume, cuts, 1);
    assert.ok(parted);
    near(measure(go(volume, parted.change.mesh)), [0.016, 0.032], "beside the layer");
    // Turned as a whole it is not drawn at all.
    assert.deepEqual(tearWeaker(volume, strainVolume(volume, volume.rest.map((_, k) => volume.rest[k - (k % 3) + [1, 2, 0][k % 3]])), 1), []);

    assert.equal(tearVolume(volume, strains, 0.4, 1), null);
    const tear = tearVolume(volume, strains, 0.1, 1);
    assert.ok(tear?.also && "point" in tear.from && "point" in tear.to);
    const [x, y, z]: readonly number[] = [tear.from.point, tear.to.point, tear.also.point].map((point) => volume.rest[3 * point]);
    near([y - x, z - x], [0, 0], "a face across the pull");
  });
});
