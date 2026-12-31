import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigLooseSheet } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IFindingReport } from "../findings/IFindingReport";
import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseSheet } from "./ILooseSheet";
import { checkFabrics } from "./checkFabrics";
import { createMesh } from "./createMesh";
import { divideMesh } from "./divideMesh";
import { layOver } from "./layOver";
import { liesOver } from "./liesOver";
import { prepareSheet } from "./prepareSheet";
import { readFirmness } from "./readFirmness";
import { readFold } from "./readFold";
import { readFoldOpening } from "./readFoldOpening";
import { weighMatter } from "./weighMatter";

describe("A sheet without strain", (): void => {
  const SIZE = 0.1, CELLS = 6;
  /** A square grid of points by a place for each, two triangles for each cell. */
  function grid(at: (x: number, y: number) => readonly [number, number, number], change: Partial<IAutoMovieRigLooseSheet> = {}): IAutoMovieRigLooseSheet {
    const [places, triangles]: [number[], number[]] = [[], []];
    for (let row: number = 0; row <= CELLS; ++row) for (let column: number = 0; column <= CELLS; ++column) places.push(...at(SIZE * column, SIZE * row));
    for (let row: number = 0; row < CELLS; ++row)
      for (let column: number = 0; column < CELLS; ++column) {
        const [a, b, c, d] = [0, 1, CELLS + 1, CELLS + 2].map((step) => row * (CELLS + 1) + column + step);
        triangles.push(a, b, c, b, d, c);
      }
    return {
      type: "sheet", id: "cloth", material: "linen", triangles: Uint32Array.from(triangles), rest: Float64Array.from(places), fixed: [],
      thickness: 0.001, density: 0.2, stretch: 5000, shear: 2500, bend: 1e-5, ...change,
    };
  }
  /** Six numbers for each triangle of the grid in its own plane, turned and moved as one piece. */
  function piece(sheet: IAutoMovieRigLooseSheet, turn: number): Float64Array {
    const [sine, cosine] = [AutoMovieGeometryMath.sin(turn), AutoMovieGeometryMath.cos(turn)];
    return Float64Array.from([...sheet.triangles].flatMap((point) => {
      const [x, y] = [SIZE * (point % (CELLS + 1)), SIZE * Math.floor(point / (CELLS + 1))];
      return [3 + cosine * x - sine * y, sine * x + cosine * y];
    }));
  }
  function matterOf(declared: IAutoMovieRigLooseSheet): ILooseMatter {
    const mesh = createMesh(declared);
    return { index: 0, part: { body: 0, link: null, loose: 0 }, declared, materials: [{ id: declared.material, material: null }], first: 0, count: mesh.count, radius: declared.thickness / 2, mesh, rest: declared.rest };
  }
  function prepare(declared: IAutoMovieRigLooseSheet, told: readonly string[] = []): ILooseSheet {
    const report: IFindingReport = createFindingReport("test");
    const sheet = prepareSheet(report, matterOf(declared), declared);
    assert.deepEqual(report.findings.map(({ kind }) => kind), told);
    return sheet;
  }
  /** The curvature of each triangle when its points lie at some places. */
  function bend({ curvatures, folds }: ILooseSheet, places: ArrayLike<number>): readonly (readonly [number, number, number])[] {
    const read = (point: number): readonly number[] => [places[3 * point], places[3 * point + 1], places[3 * point + 2]];
    const angles = folds.map(({ points: [a, b, c, d], angle }) => readFoldOpening(readFold(read(a), read(b), read(c), read(d)), angle));
    return curvatures.map((own) => own.reduce<[number, number, number]>(([xx, xy, yy], one) => [xx + one.xx * angles[one.fold], xy + one.xy * angles[one.fold], yy + one.yy * angles[one.fold]], [0, 0, 0]));
  }
  const even = (x: number, y: number): readonly [number, number, number] => [x, y, 0];

  test("a panel is read once for all of its triangles and their corners", (): void => {
    let reads: number = 0;
    const sheet = prepare(grid((x, y) => [x, y, 0], {
      panels: [{ from: 0, count: 2 * CELLS, get density() { ++reads; return 0.4; }, bend: 0.04 }],
    }));
    const weights = weighMatter(sheet);
    const stiffness = readFirmness(sheet, new Float64Array(sheet.count).fill(1));
    assert.equal(reads, 1);
    for (const [k, weight] of weights.entries())
      assert.ok(Math.abs(weight - (k < 2 * CELLS ? 0.4 : 0.2) * SIZE * SIZE / 2) < 1e-14);
    for (const [k, value] of stiffness.entries())
      assert.ok(Math.abs(value - (k < 2 * (CELLS + 1) ? 0.04 / 0.4 : 1e-5 / 0.2)) < 1e-14);
  });

  test("the first unlined triangle and each run report their own shear in declaration order", (): void => {
    const sheet = grid((x, y) => [x, y, 0], {
      shear: 5000,
      panels: [{ from: 5, count: 1, shear: null }, { from: 0, count: 2, shear: 1 }, { from: 2, count: 1 }],
    });
    const report = createFindingReport("fabric");
    checkFabrics(report, sheet, 2, 7);
    assert.deepEqual(report.findings.map(({ kind, value }) => [kind, value]), [
      ["conflict", [2, 7, 3, 5000]], ["conflict", [2, 7, 5]],
      ["conflict", [2, 7, 0, 1]], ["conflict", [2, 7, 2, 5000]],
    ]);
  });

  test("a lower sheet is prepared once for all those that rest on it in either order", (): void => {
    function layer(id: string, half: number, z: number, over: string[]): ILooseMatter {
      const sheet: IAutoMovieRigLooseSheet = {
        type: "sheet", id, over, material: "linen", fixed: [], thickness: 0.002,
        rest: Float64Array.of(-half, -half, z, half, -half, z, half, half, z, -half, half, z, 0, 0, z),
        triangles: Uint32Array.of(0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4),
        density: 0.2, stretch: 5000, shear: 2500, bend: 0,
      };
      return matterOf(sheet);
    }
    const shirt = layer("shirt", 1, 0, []);
    const coat = layer("coat", 0.5, 0.0005, ["shirt"]);
    const cape = layer("cape", 0.25, 0.001, ["coat"]);
    for (const order of [[shirt, coat, cape], [cape, coat, shirt]]) {
      let reads: number = 0;
      const matters = order.map((part, i) => ({
        ...part, first: 5 * i,
        get mesh() { if (part === shirt) ++reads; return part.mesh; },
      }));
      const places = new Float64Array(45);
      for (const part of matters) places.set(part.rest, 3 * part.first);
      layOver({ matters, radii: new Float64Array(15).fill(0.001) }, places);
      assert.equal(reads, 1);
      for (const [i, part] of [shirt, coat, cape].entries())
        assert.equal(places[15 * order.indexOf(part) + 14], i * 0.002);
    }
    const loop = layer("shirt", 1, 0, ["coat"]);
    assert.deepEqual(liesOver([loop, coat, cape, { ...shirt, index: 1 }]), new Set([8, 9]));
  });

  test("its slopes read the stretch along both threads, however it lies", (): void => {
    const plain = grid(even);
    const turn = 0.4;
    const thread = Float64Array.from({ length: plain.triangles.length }, (_, k) => [AutoMovieGeometryMath.cos(turn), AutoMovieGeometryMath.sin(turn), 0][k % 3]);
    for (const declared of [grid(even), { ...plain, flat: piece(plain, turn), thread }]) {
      const { slopes, areas, mesh: { cells } } = prepare(declared);
      assert.ok(Math.abs(areas.reduce((sum, one) => sum + one, 0) - 0.36) < 1e-12);
      // Drawn out by a tenth along the first thread and sheared by a fifth.
      for (let cell: number = 0; cell < areas.length; ++cell) {
        const sums = [0, 0, 0, 0];
        for (let corner: number = 0; corner < 3; ++corner) {
          const point = cells[3 * cell + corner];
          const [x, y] = [plain.rest[3 * point], plain.rest[3 * point + 1]];
          for (const [k, value] of [1.1 * x + 0.2 * y, y].entries())
            for (let axis: number = 0; axis < 2; ++axis) sums[2 * axis + k] += slopes[6 * cell + 2 * corner + axis] * value;
        }
        for (const [k, value] of [1.1, 0, 0.2, 1].entries()) assert.ok(Math.abs(sums[k] - value) < 1e-9, `${sums.join()} in ${cell}`);
      }
    }
  });

  test("a sheet on a drum has one curvature, up to its free sides", (): void => {
    const radius = 10;
    const round = grid((x, y) => [radius * AutoMovieGeometryMath.sin(x / radius), y, radius * AutoMovieGeometryMath.cos(x / radius)]);
    for (const [curved, expected] of [[bend(prepare(grid(even)), round.rest), 1 / radius], [bend(prepare(round), round.rest), 0]] as const)
      for (const [xx, xy, yy] of curved) {
        assert.ok(Math.abs(Math.abs(xx) - expected) < 1e-3 / radius, `${xx} along`);
        assert.ok(Math.abs(xy) < 1e-3 / radius && Math.abs(yy) < 1e-3 / radius, `${xy} mixed and ${yy} across`);
      }
    // The order of the corners of single triangles changes nothing but the sign of what is read there.
    const mixed = round.triangles.slice();
    for (let at: number = 0; at < mixed.length; at += 9) [mixed[at + 1], mixed[at + 2]] = [mixed[at + 2], mixed[at + 1]];
    const thread = Float64Array.from({ length: mixed.length }, (_, k) => Number(k % 3 === 0));
    for (const [xx] of bend(prepare(grid(even, { triangles: mixed, thread })), round.rest)) assert.ok(Math.abs(Math.abs(xx) - 1 / radius) < 1e-3 / radius);
  });

  test("a flat piece gives lengths, mass and bends, and the rest places nothing but the begin", (): void => {
    const crumpled = grid((x, y) => [0.7 * x, 0.9 * y, 0.02 * AutoMovieGeometryMath.sin(40 * x + 9 * y)]);
    const declared = { ...crumpled, flat: piece(crumpled, 0) };
    const sheet = prepare(declared);
    assert.ok(sheet.folds.every(({ angle }) => angle === 0));
    assert.ok(Math.abs(weighMatter(matterOf(declared)).reduce((sum, one) => sum + one, 0) - 0.2 * 0.36) < 1e-12);
    for (const { points, closed, lengths, areas, across } of sheet.threads) {
      assert.ok(!closed && points.length === CELLS + 1 && lengths.length === CELLS && areas.length === CELLS);
      for (const [k, length] of lengths.entries()) {
        assert.ok(Math.abs(length - SIZE) < 1e-12);
        assert.equal(Math.abs(points[k + 1] - points[k]), across ? CELLS + 1 : 1);
      }
    }
    assert.equal(sheet.threads.length, 2 * (CELLS + 1));
    assert.deepEqual(sheet.single, [[], []]);
    // The edges along each thread stand for the whole area once.
    for (const across of [false, true])
      assert.ok(Math.abs(sheet.threads.filter((one) => one.across === across).flatMap(({ areas }) => areas).reduce((sum, one) => sum + one, 0) - 0.36) < 1e-12);
  });

  test("the threads of an elastic panel count only its own side of a rigid seam", (): void => {
    const count = 2 * CELLS;
    const sheet = prepare(grid(even, {
      thread: Float64Array.from({ length: 3 * count * CELLS }, (_, k) => Number(k % 3 === 0)),
      across: 2000,
      panels: [{ from: 0, count, stretch: null, across: null, shear: null }],
    }));
    for (const [cell, fabric] of sheet.fabrics.entries())
      assert.equal(fabric.contraction, cell < count ? 0 : null);
    for (const across of [false, true]) {
      const rows = sheet.threads.filter((row) => row.across === across);
      const cells = rows.flatMap(({ facets }) => facets.flat()).sort((a, b) => a - b);
      assert.deepEqual(cells, Array.from({ length: count * (CELLS - 1) }, (_, i) => count + i));
      const area = rows.flatMap(({ areas }) => areas).reduce((sum, value) => sum + value, 0);
      assert.ok(Math.abs(area - CELLS * (CELLS - 1) * SIZE * SIZE) < 1e-12);
    }
  });

  test("a tube whose thread nobody states has rings that close", (): void => {
    const around = 12;
    const rest = Float64Array.from({ length: 3 * around * 3 }, (_, k) => {
      const [point, axis] = [Math.floor(k / 3), k % 3];
      const angle = (2 * Math.PI * (point % around)) / around;
      return axis === 1 ? 0.1 * Math.floor(point / around) : 0.2 * (axis === 0 ? AutoMovieGeometryMath.cos(angle) : AutoMovieGeometryMath.sin(angle));
    });
    const cells: number[] = [];
    for (let cell: number = 0; cell < 2 * around; ++cell) {
      const [row, column] = [Math.floor(cell / around), cell % around];
      const [a, b] = [row * around + column, row * around + ((column + 1) % around)];
      cells.push(a, b, a + around, b, b + around, a + around);
    }
    const { threads, single } = prepare({ ...grid(even), rest, triangles: Uint32Array.from(cells) });
    const rings = threads.filter(({ closed }) => closed);
    assert.equal(rings.length, 3);
    assert.ok(rings.every(({ points, lengths }) => points.length === around && lengths.length === around));
    assert.equal(threads.length, 3 + around);
    assert.deepEqual(single, [[], []]);
  });

  test("a cut keeps the area and the flat place of every part", (): void => {
    const plain = grid((x, y) => [0.8 * x, y, 0]);
    const declared = { ...plain, flat: piece(plain, 1) };
    const matter = matterOf(declared);
    const { mesh } = divideMesh(matter.mesh, declared.rest, [], [{ cell: 7, place: [0.8 * 0.37, 0.08, 0] }, { cell: 20, place: [0.8 * 0.43, 0.12, 0] }]);
    assert.ok(mesh.parents.length > matter.mesh.parents.length);
    const rest = Float64Array.from({ length: 3 * mesh.count }, (_, k) => [0, 1, 2].reduce((sum, own) => sum + mesh.weights[3 * Math.floor(k / 3) + own] * declared.rest[3 * mesh.points[3 * Math.floor(k / 3) + own] + (k % 3)], 0));
    const report: IFindingReport = createFindingReport("test");
    const sheet = prepareSheet(report, { ...matter, mesh, count: mesh.count, rest }, declared);
    assert.equal(report.findings.length, 0);
    const parts = new Float64Array(matter.mesh.parents.length);
    const weights = weighMatter(sheet);
    for (const [cell, parent] of mesh.parents.entries()) {
      parts[parent] += sheet.areas[cell];
      assert.equal(weights[cell], sheet.areas[cell] * declared.density);
    }
    for (const part of parts) assert.ok(Math.abs(part - (SIZE * SIZE) / 2) < 1e-15);
  });

  test("a crease rests at its stated angle, in a sheet of one piece, of flat ones and in a cut one", (): void => {
    const line = 3;
    const edges = Uint32Array.from({ length: 2 * CELLS }, (_, k) => line + (CELLS + 1) * Math.ceil(k / 2));
    for (const degrees of [120, -75, 180]) {
      const turn = (degrees * Math.PI) / 180;
      const creased = (declared: IAutoMovieRigLooseSheet): IAutoMovieRigLooseSheet => ({ ...declared, folds: [{ edges, degrees }] });
      // The corners of the grid run counterclockwise from +Z, so a positive angle lifts what lies beyond the line.
      const laid = grid((x, y) => { const far = Math.max(0, x - SIZE * line); return [x - far + far * AutoMovieGeometryMath.cos(turn), y, far * AutoMovieGeometryMath.sin(turn)]; });
      const plain = grid(even);
      for (const declared of [creased(plain), creased({ ...plain, flat: piece(plain, 0.7) })])
        for (const curved of bend(prepare(declared), laid.rest)) for (const one of curved) assert.ok(Math.abs(one) < 1e-6, `${one} at ${degrees} degrees`);
      assert.ok(bend(prepare(creased(plain)), plain.rest).some(([xx]) => Math.abs(xx) > 1), "flat, it is bent");

      const whole = matterOf(plain);
      const { mesh } = divideMesh(whole.mesh, plain.rest, [], [{ cell: 5, place: [SIZE * line, 0.04, 0] }]);
      const place = (point: number, axis: number): number => [0, 1, 2].reduce((sum, own) => sum + mesh.weights[3 * point + own] * plain.rest[3 * mesh.points[3 * point + own] + axis], 0);
      const rest = Float64Array.from({ length: 3 * mesh.count }, (_, k) => place(Math.floor(k / 3), k % 3));
      const { folds } = prepareSheet(createFindingReport("test"), { ...whole, mesh, count: mesh.count, rest }, creased(plain));
      const on = folds.filter(({ points: [a, b] }) => [a, b].every((point) => Math.abs(place(point, 0) - SIZE * line) < 1e-12));
      assert.ok(on.length >= CELLS && on.every(({ angle }) => Math.abs(Math.abs(angle) - Math.abs(turn)) < 1e-12));
      assert.ok(folds.every((fold) => on.includes(fold) || fold.angle === 0));
    }
  });

  test("a crease that cannot be is told", (): void => {
    const plain = grid(even);
    const angles = (folds: IAutoMovieRigLooseSheet["folds"], told: readonly string[]): readonly number[] =>
      prepare({ ...plain, folds }, told).folds.flatMap(({ angle }) => (angle === 0 ? [] : [Math.abs(angle)]));
    // Two corners of the grid far apart, and a free side.
    assert.deepEqual(angles([{ edges: Uint32Array.of(0, 20, 0, 1), degrees: 30 }], ["reference", "reference"]), []);
    assert.deepEqual(angles([{ edges: Uint32Array.of(3, 10), degrees: 90 }, { edges: Uint32Array.of(10, 3), degrees: 45 }], ["conflict"]), [Math.PI / 2]);
    assert.deepEqual(angles([{ edges: Uint32Array.of(3, 10), degrees: 200 }], ["range"]), [Math.PI]);
  });

  test("what cannot be read is told, and something is taken in its place", (): void => {
    const plain = grid(even);
    assert.ok(Math.abs(prepare({ ...plain, flat: Float64Array.of(1, 2) }, ["range"]).areas[0] - (SIZE * SIZE) / 2) < 1e-15);
    const thread = Float64Array.from({ length: plain.triangles.length }, (_, k) => (k < 3 ? Number(k === 2) : Number(k % 3 === 0)));
    const whole = prepare({ ...plain, thread: thread.map((_, k) => Number(k % 3 === 0)) }).slopes;
    for (const [k, slope] of prepare({ ...plain, thread }, ["range"]).slopes.entries()) assert.ok(Math.abs(slope - whole[k]) < 1e-12);
    const flat = piece(plain, 0);
    flat.set([0, 0, 0, 0, 0, 0]);
    const { areas, slopes, curvatures } = prepare({ ...plain, flat }, ["range"]);
    assert.ok(areas[0] === 0 && slopes.subarray(0, 6).every((one) => one === 0) && curvatures[0].length === 0);
  });
});
