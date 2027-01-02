import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigLooseSheet, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { IGarmentObstacle } from "../garment-wear/IGarmentObstacle";
import { raiseObstacles } from "../garment-wear/raiseObstacles";
import { readGarmentNear } from "../garment-wear/readGarmentNear";
import { requestGarment } from "../garment-wear/requestGarment";
import { boundLooseLinks } from "./boundLooseLinks";
import { createCloseCollector } from "./createCloseCollector";
import { createState } from "./createState";
import { divideMesh } from "./divideMesh";
import { layStart } from "./layStart";
import { listClose } from "./listClose";
import { measurePair } from "./measurePair";
import { placeLooseLinks } from "./placeLooseLinks";
import { prepareEnds } from "./prepareEnds";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { readWalls } from "./readWalls";
import { readYield } from "./readYield";
import { searchMeshes } from "./searchMeshes";
import { settleLoose } from "./settleLoose";
import { settleLooseRest } from "./settleLooseRest";
import { solveSheetRest } from "./solveSheetRest";
import { visitMeshPairs } from "./visitMeshPairs";

describe("solveSheetRest", (): void => {
  const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const DOWN: IAutoMovieVector3 = { x: 0, y: -9.81, z: 0 };

  type Place = readonly [number, number, number];

  /**
   * A grid of squares that is laid somewhere.
   *
   * @param closed Whether the last column is the first one again, as in a tube.
   */
  function grid(
    columns: number,
    rows: number,
    [wide, high]: readonly [number, number],
    thickness: number,
    density: number,
    lay: (column: number, row: number) => Place,
    closed: boolean = false,
  ): IAutoMovieRigLooseSheet {
    const each: number = closed ? columns : columns + 1;
    const corners: readonly (readonly [number, number])[] = Array.from({ length: columns * rows }, (_, i) => {
      const [u, v]: [number, number] = [i % columns, Math.floor(i / columns)];
      return [[u, v], [u + 1, v], [u, v + 1], [u + 1, v], [u + 1, v + 1], [u, v + 1]] as const;
    }).flat();
    return {
      type: "sheet", id: "cloth", material: "cloth", thickness, density,
      stretch: 400, across: 220, shear: 40, bend: 0.00002, damping: 0,
      triangles: Uint32Array.from(corners, ([u, v]) => v * each + (u % each)),
      flat: Float64Array.from(corners.flatMap(([u, v]) => [u * wide, v * high])),
      rest: Float64Array.from(Array.from({ length: each * (rows + 1) }, (_, i) => lay(i % each, Math.floor(i / each))).flat()),
      fixed: [],
    };
  }

  /** A bar along x with as many flat sides, whose edges stand at the radius. */
  function bar(radius: number, sides: number, half: number, clearance: number): IGarmentObstacle {
    const positions: number[] = [-half, half].flatMap((x: number): number[] =>
      Array.from({ length: sides }, (_: unknown, k: number): number[] => {
        const turn: number = (2 * Math.PI * k) / sides;
        return [x, radius * AutoMovieGeometryMath.cos(turn), radius * AutoMovieGeometryMath.sin(turn)];
      }).flat());
    const indices: number[] = Array.from({ length: sides }, (_: unknown, k: number): number[] => {
      const next: number = (k + 1) % sides;
      return [k, next, sides + k, sides + k, next, sides + next,
        ...(k > 0 && next > 0 ? [sides, sides + k, sides + next, 0, next, k] : [])];
    }).flat();
    return { positions, indices, clearance };
  }

  test("streamed neighbours keep the flat separation and joined exclusions at the search limit", (): void => {
    const side: number = 1 / 1024;
    const thickness: number = 8 * side;
    const slack: number = 2 * side;
    const reach: number = thickness + readGarmentNear(thickness) + 2 * slack;
    for (const joined of [false, true]) {
      const cloth: IAutoMovieRigLooseSheet = grid(1, 1, [side, side], thickness, 0.2, (i, j) =>
        i && j ? [0, 0, reach] : [i, j, 0]);
      const props = requestGarment(cloth, thickness, [], [], joined ? [[0, 3]] : [], NONE, 0.5);
      const one = prepareLoose(createFindingReport("fold"), props);
      const state = createState(one, layStart(one, 0), 0, one.rest.slice());
      const meshes = prepareSpan(one, 0, props.interval.end, state).meshes!;
      for (const height of [reach - Number.EPSILON, reach, reach + Number.EPSILON]) {
        const before: Float64Array = state.places.slice();
        before[11] = height;
        const given = { one, meshes, sweep: { before }, from: state, radii: one.radii, glues: [] };
        const watch = searchMeshes(one, meshes, before, slack);
        const collector = createCloseCollector(given, slack);
        const count: number = visitMeshPairs(one, meshes, before, slack, collector);
        assert.equal(count, (watch.corners.length + watch.edges.length) / 2);
        assert.deepEqual(collector.close, listClose(given, watch, slack));
        const corner = collector.close.find(({ own, points }) => own === 1 && points[0] === 3);
        assert.equal(corner?.need, joined || height > reach ? undefined : Math.SQRT2 * side);
      }
    }
  });

  test("a free seam must pass the displacement check even on the last draw", (): void => {
    const side: number = 0.03;
    const ply: IAutoMovieRigLooseSheet = grid(1, 1, [side, side], 0.001, 0.2, (i, j) => [i * side, j * side, 0]);
    // Each square has four sides and one diagonal. A stitch draws at most a quarter of their mean per step.
    const draw: number = side * (4 + Math.SQRT2) / 20;
    for (const steps of [479.5, 480, 481]) {
      const gap: number = draw * steps;
      const cloth: IAutoMovieRigLooseSheet = {
        ...ply,
        triangles: Uint32Array.from([...ply.triangles, ...ply.triangles.map((p) => p + 4)]),
        flat: Float64Array.from([...ply.flat!, ...ply.flat!]),
        rest: Float64Array.from([...ply.rest, ...ply.rest.map((v, k) => k % 3 === 0 ? v + side + gap : v)]),
      };
      const props = requestGarment(cloth, cloth.thickness, [], [], [[1, 4], [3, 6]], NONE, 0.5);
      const report = createFindingReport("draw");
      const { rests, state } = settleLoose(prepareLoose(report, props), { left: props.most }, true);
      // Both panels move half the remaining gap. Only the half draw is short enough.
      assert.equal(rests, steps < 480, String(steps));
      assert.deepEqual(report.findings.map(({ kind }) => kind), rests ? [] : ["undecided"]);
      for (const corner of [1, 3])
        assert.equal(measurePair(state.places, corner, corner + 3) <= cloth.thickness, steps <= 480);
    }
  });

  function fallingStrip(away: number) {
    const [cell, thickness, radius]: [number, number, number] = [0.02, 0.001, 0.06];
    const cloth: IAutoMovieRigLooseSheet = grid(1, 10, [cell, cell], thickness, 0.187, (column, row): Place =>
      [column * cell, 0.1, (row - 5) * cell]);
    const solid: IGarmentObstacle = bar(radius, 12, 0.2, thickness);
    const moved: IGarmentObstacle = { ...solid, positions: Array.from(solid.positions, (value, k) => (k % 3 === 0 ? value + away : value)) };
    return requestGarment(cloth, thickness, raiseObstacles([moved], thickness), [], [], DOWN, 0.5);
  }

  test.each([8, 16])("only solids receive boxes when %i points test the wall", (count): void => {
    const one = prepareLoose(createFindingReport("wall"), fallingStrip(0));
    const state = createState(one, layStart(one, 0), 0, one.rest.slice());
    const mesh = prepareSpan(one, 0, 1 / 60, state).meshes!;
    const active = { ...mesh, activePoints: mesh.activePoints.slice(0, count) };
    assert.equal(active.activePoints.length, count);
    let placements = 0;
    let boxes = 0;
    const watched = {
      ...one,
      carriers: new Proxy(one.carriers, {
        get(target, key, receiver) {
          if (key === "0") ++placements;
          return Reflect.get(target, key, receiver);
        },
      }),
      links: { ...one.links!, faults: new Proxy(one.links!.faults, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++boxes;
          return Reflect.get(target, key, receiver);
        },
      }) },
    };
    const read = (given: typeof one) => readWalls(
      given, active, state.places, state.rigids, 0, 1,
      { gaps: new Float64Array(0), spots: new Float64Array(0), points: new Map(), facets: new Map() },
    );
    const plain = read(one);
    assert.equal(plain.readings.length, count);
    assert.deepEqual(read(watched), plain);
    assert.deepEqual({ placements, boxes }, { placements: 1, boxes: 1 });
  });

  test("a standing bar is placed once for all looks while the strip falls", (): void => {
    const request = fallingStrip(0);
    const one = prepareLoose(createFindingReport("rest"), request);
    const state = createState(one, layStart(one, 0), 0, one.rest.slice());
    const longest = 1 / 60;
    const bounds = { shuts: 0, longest, way: one.distance, lasts: longest };
    const span = prepareSpan(one, 0, longest, state);
    let placements = 0;
    const carriers = new Proxy(one.carriers, {
      get(target, key, receiver) {
        if (key === "0") ++placements;
        return Reflect.get(target, key, receiver);
      },
    });
    const rest = solveSheetRest({ ...one, carriers }, span, state, bounds, { left: request.most });
    assert.ok(typeof rest !== "string", String(rest));
    assert.ok(rest.places[1] < state.places[1]);
    // One velocity frame and one collision pose.
    assert.equal(placements, 2);
  });

  test.each(["terminal", "rise"])("a changed support %s precludes static sheet rest", (kind): void => {
    const request = fallingStrip(0);
    const one = prepareLoose(createFindingReport("moves"), request);
    const state = createState(one, layStart(one, 0), 0, one.rest.slice());
    const longest = 1 / 60;
    const bounds = { shuts: 0, longest, way: one.distance, lasts: longest };
    const span = prepareSpan(one, 0, longest, state);
    const movers = one.movers.map((item, index) => {
      if (index !== one.carriers[0]) return item;
      const place = {
        ...item.move.place, times: Float64Array.of(0, longest / 2),
        ...(kind === "terminal"
          ? { terminal: Float64Array.of(0, 1, 0) }
          : { repeats: { count: 2, rise: Float64Array.of(0, 1, 0) } }),
      };
      return { ...item, move: { ...item.move, place } };
    });
    const rest = solveSheetRest({ ...one, movers }, span, state, bounds, { left: request.most });
    assert.equal(typeof rest === "string" ? rest : "accepted", "a body that moves");
  });

  test("a strip above a bar falls on it and rests, and one beside it is given up at once", (): void => {
    const [above, aside] = [0, 10].map((away) => {
      const request = fallingStrip(away);
      const budget = { left: request.most };
      const { rests } = settleLoose(prepareLoose(createFindingReport("falls"), request), budget, true);
      return { rests, work: request.most - budget.left };
    });
    assert.equal(above!.rests, true, JSON.stringify(above));
    assert.equal(aside!.rests, false);
    // It looks at the cloth once, where the other one is looked at and solved in every step of its fall.
    assert.ok(10 * aside!.work < above!.work, JSON.stringify([above, aside]));
  });

  test("the same two triangles determine the mass, thickness and fluid response at their common edge", (): void => {
    const cloth = {
      ...grid(1, 1, [1, 1], 0.02, 1, (x, y) => [2 * x, y, 0]), face: 2,
      panels: [{ from: 1, count: 1, thickness: 0.03, density: 2 }],
    };
    const props = requestGarment(cloth, cloth.thickness, [], [], [], NONE, 0.5);
    const report = createFindingReport("panels");
    const one = prepareLoose(report, props);
    const { takes, faces } = readYield(one, 0);
    assert.deepEqual(report.findings, []);
    const fabric = one.meshes!.sheets[0]!.fabrics;
    const thin = fabric[0]!.thickness;
    const thick = fabric[1]!.thickness;
    assert.ok(Math.abs(thick - thin - 0.01) < 1e-15);
    // The two flat triangles each have half a square metre. In space each covers a square metre.
    for (const [k, share] of [1, 3, 3, 2].entries()) {
      assert.ok(Math.abs(one.masses[k]! - share / 6) < 1e-15);
      assert.equal(one.radii[k], (k === 0 ? thin : thick) / 2);
      assert.ok(Math.abs(one.meshes!.areas[k]! - (k === 0 || k === 3 ? 1 : 2) / 3) < 1e-15);
      assert.ok(Math.abs(faces[k]! - [1, 2 / 3, 2 / 3, 1 / 2][k]!) < 1e-15);
      assert.ok(Math.abs(takes[k]! - [thin, (thin + thick) / 3, (thin + thick) / 3, thick / 2][k]!) < 1e-15);
    }
  });

  test("an intact sheet supplies the same weighted end without reading neighbours until it needs axes", (): void => {
    const cloth = grid(1, 1, [1, 1], 0.001, 1, (x, y) => [x, y, 0]);
    const props = requestGarment(cloth, cloth.thickness, [], [], [], NONE, 0.5);
    const report = createFindingReport("end");
    const one = prepareLoose(report, props);
    let reads: number = 0;
    const declared = {
      ...cloth,
      get triangles(): Uint32Array {
        ++reads;
        return cloth.triangles;
      },
    };
    let names: number = 0;
    const part = one.matters[0]!.part;
    const matter = { ...one.matters[0]!, first: 7, declared, get part() { ++names; return part; } };
    const read = prepareEnds(report, props, { matters: [matter], carried: [] }, [], () => null);
    const end = {
      type: "points" as const, body: 0, part: 0,
      points: Uint32Array.of(3, 1, 2, 0, 3, 2), weights: Float64Array.of(0.25, 0.5, 0.25, 0, 0.25, -0.25),
    };
    const bare = read(0, end, false);
    assert.deepEqual(bare?.points, [8, 10]);
    assert.deepEqual(bare?.weights, [0.5, 0.5]);
    assert.equal(reads, 0);
    const framed = read(0, end, true);
    assert.ok(reads > 0 && framed?.site);
    assert.deepEqual(framed.points, bare?.points);
    assert.deepEqual(framed.weights, bare?.weights);
    const offset = read(0, {
      ...end, at: { position: { x: 0, y: 0, z: 0.1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }, false);
    assert.deepEqual(offset?.site?.offset, { x: 0, y: 0, z: 0.1 });
    assert.deepEqual(offset?.points, bare?.points);
    assert.equal(names, 1);
    const { mesh, made } = divideMesh(matter.mesh, cloth.rest, [], [{ cell: 0, place: [0.25, 0.25, 0] }]);
    const cut = prepareLoose(report, props, [{ body: 0, loose: 0, mesh }]);
    const after = prepareEnds(report, props, cut, [], () => null);
    const at = { ...end, points: Uint32Array.of(0, 1, 2), weights: Float64Array.of(0.5, 0.25, 0.25) };
    const carried = after(0, at, false);
    assert.deepEqual(carried?.points, [made[0]]);
    assert.deepEqual(carried?.weights, [1]);
    assert.deepEqual(report.findings, []);
  });

  test("a tie with a stated length cannot rest with its two ends coincident", (): void => {
    const ply = grid(1, 1, [1, 1], 0.001, 1, (x, y) => [x, y, 0]);
    const cloth = {
      ...ply,
      triangles: Uint32Array.from([...ply.triangles, ...ply.triangles.map((p) => p + 4)]),
      flat: Float64Array.from([...ply.flat!, ...ply.flat!]),
      rest: Float64Array.from([...ply.rest, ...ply.rest.map((v, k) => k % 3 === 2 ? 0.125 : v)]),
      ties: Uint32Array.of(0, 4),
    };
    for (const [together, sewn, coupled] of [[false, false, false], [true, false, false], [true, true, false], [true, true, true]] as const) {
      const sheet = coupled ? { ...cloth, ties: Uint32Array.of(0, 4, 4, 5) } : cloth;
      const props = requestGarment(sheet, cloth.thickness, [], [], sewn ? [[0, 4]] : [], NONE, 0.5);
      const one = prepareLoose(createFindingReport("tie"), { ...props, contacts: [] });
      assert.deepEqual(one.holds.flatMap(({ gap }) => gap === undefined ? [] : [gap]), coupled ? [0.125, 1] : [0.125]);
      const longest = 1 / 60;
      const bounds = { shuts: 0, longest, way: one.distance, lasts: longest };
      const state = createState(one, layStart(one, 0), 0, one.rest.slice());
      if (together) state.places.set(ply.rest, ply.rest.length);
      assert.equal(measurePair(state.places, 0, 4), together ? 0 : 0.125);
      const span = prepareSpan(one, 0, longest, state);
      const result = solveSheetRest(one, span, state, bounds, { left: props.most });
      assert.ok(typeof result !== "string", String(result));
      const gap = measurePair(result.places, 0, 4);
      assert.equal(result.moves === null, !sewn, JSON.stringify({ together, sewn, coupled, gap }));
      if (sewn) assert.equal(gap, 0);
      else assert.ok(Math.abs(gap - 0.125) <= one.distance, String(gap));
      if (coupled) assert.ok(Math.abs(measurePair(result.places, 4, 5) - 1) <= one.distance);
    }
  });

  test.each([1, -2])("a rest keeps the held levels after separating plies and setting tie lengths at scale %i", (scale): void => {
    const side: number = Math.abs(scale);
    const thickness: number = 0.001 * side;
    const near: number = readGarmentNear(thickness);
    const ply = grid(1, 1, [side, side], thickness, 1, (x, y) => [x * side, y * side, 0]);
    const up = { x: 0, y: 0, z: Math.sign(scale) };
    const answers = [];
    for (const tied of [false, true]) {
      const apart: number = tied ? 0.125 * side : near;
      const cloth = {
        ...ply,
        triangles: Uint32Array.from([...ply.triangles, ...ply.triangles.map((p) => p + 4)]),
        flat: Float64Array.from([...ply.flat!, ...ply.flat!]),
        rest: Float64Array.from([...ply.rest, ...ply.rest.map((v, k) => k % 3 === 2 ? up.z * apart : v)]),
        ...(tied && { ties: Uint32Array.of(0, 4, 1, 5, 2, 6, 3, 7) }),
      };
      for (const both of [false, true]) {
        const levels = (both ? [0, 1, 2, 3, 4, 5, 6, 7] : [4, 5, 6, 7]).map((particle) => ({
          particle, up, height: particle < 4 ? 0 : tied ? apart + 8 * near : apart,
        }));
        const request = requestGarment(cloth, thickness, [], levels, [], NONE, 0.5);
        const budget = { left: request.most };
        const report = createFindingReport("levels");
        const { rests, state: { places } } = settleLoose(prepareLoose(report, request), budget, true);
        const missed = Math.max(...levels.map(({ particle, height }) => Math.abs(up.z * places[3 * particle + 2]! - height)));
        const gaps = [0, 1, 2, 3].map((point) => measurePair(places, point, point + 4));
        const clear = gaps.every((gap) => tied ? Math.abs(gap - apart) <= near : gap >= thickness);
        const told = report.findings.some(({ kind, value }) => kind === "undecided" && value === missed);
        answers.push({ tied, both, rests, missed, clear, told, work: request.most - budget.left });
      }
    }
    for (const { tied, both, rests, missed, clear, told, work } of answers) {
      assert.equal(rests, !both, JSON.stringify(answers));
      assert.equal(told, both, JSON.stringify(answers));
      assert.ok(clear && (both || missed <= near), JSON.stringify(answers));
      if (both) assert.ok(work <= answers.find((one) => one.tied === tied && !one.both)!.work, JSON.stringify(answers));
    }
  });

  test("two thick plies that one tie joins rest beside each other", (): void => {
    const [cell, thickness]: [number, number] = [0.05, 0.003];
    const [low, high]: readonly IAutoMovieRigLooseSheet[] = [0, 0.02].map((z) =>
      grid(2, 2, [cell, cell], thickness, 0.6, (column, row): Place => [column * cell, row * cell, z]));
    const both: IAutoMovieRigLooseSheet = {
      ...low!,
      triangles: Uint32Array.from([...low!.triangles, ...Array.from(high!.triangles, (point) => point + 9)]),
      flat: Float64Array.from([...low!.flat!, ...high!.flat!]),
      rest: Float64Array.from([...low!.rest, ...high!.rest]),
    };
    const { rests, value } = settleLooseRest(requestGarment(both, thickness, [], [], [[4, 13]], NONE, 0.5));
    assert.equal(rests, true);
    const apart: readonly number[] = [0, 1, 2].map((axis) => value[3 * 4 + axis]! - value[3 * 13 + axis]!);
    const gap: number = Math.sqrt(apart.reduce((sum, way) => sum + way * way, 0));
    assert.ok(gap <= thickness + 2 * readGarmentNear(thickness), String(gap));
    for (const at of [4, 13])
      for (const offset of [-3, -2, -1, 1, 2, 3]) {
        const extra = measurePair(value, at, at + offset) - measurePair(both.rest, at, at + offset);
        assert.ok(extra <= readGarmentNear(thickness), String(extra));
      }
  });

  test("a place that a free and a carried point share stays where the carried one is", (): void => {
    const [cell, thickness]: [number, number] = [0.05, 0.001];
    const near: number = readGarmentNear(thickness);
    const [left, right]: readonly IAutoMovieRigLooseSheet[] = [0, 1].map((side) =>
      grid(1, 3, [cell, cell], thickness, 0.6, (column, row): Place => [(column - 1 + side) * cell + side * near / 2, -row * cell, 0]));
    const both: IAutoMovieRigLooseSheet = {
      ...left!,
      triangles: Uint32Array.from([...left!.triangles, ...Array.from(right!.triangles, (point) => point + 8)]),
      flat: Float64Array.from([...left!.flat!, ...right!.flat!]),
      rest: Float64Array.from([...left!.rest, ...right!.rest]),
      fixed: [{ link: "root", points: Uint32Array.of(0, 1) }],
    };
    const { rests, value, ...told } = settleLooseRest(requestGarment(both, thickness, [], [], [[1, 8]], DOWN, 0.5));
    assert.equal(rests, true, JSON.stringify(told));
    for (let axis: number = 0; axis < 3; ++axis) {
      assert.equal(value[3 + axis], both.rest[3 + axis]! + 0);
      assert.equal(value[24 + axis], value[3 + axis]);
    }
  });

  test.each([4, 8])("only solids receive boxes for %i solids with scaled points", (count: number): void => {
    const points: number = 64 * (count / 4);
    const cell: number = 0.001;
    const cloth: IAutoMovieRigLooseSheet = grid(points / 2 - 1, 1, [cell, cell], 0.001, 0.2, (i, j) => [i * cell, j * cell, 0.1]);
    const solids: IGarmentObstacle[] = Array.from({ length: count }, (_, k) => {
      const base = bar(0.02, 8, 0.05, 0.001);
      return {
        ...base,
        positions: Array.from(base.positions, (value: number, index: number): number =>
          index % 3 === 0 ? value + 0.05 * k : value),
      };
    });
    const props = requestGarment(cloth, 0.001, raiseObstacles(solids, 0.001), [], [], NONE, 0.5);
    const first = props.led[1]!;
    const moving: typeof props = {
      ...props,
      led: [
        props.led[0]!,
        {
          ...first,
          move: {
            ...first.move,
            place: {
              kind: "place", width: 3, times: Float64Array.of(0, 1),
              coefficients: Float64Array.of(0, 0.2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
            },
          },
        },
        ...props.led.slice(2),
      ],
    };
    const one = prepareLoose(createFindingReport("walls"), moving);
    const state = createState(one, layStart(one, 0), 0, one.rest.slice());
    const active = Uint32Array.from({ length: points }, (_, i) => i);
    const own = { activePoints: active, walls: new Map(), solidTreeCache: { tree: null } };
    const read = (
      givenPoses?: Float64Array,
      givenBoxes?: Float64Array,
      second: number = 0,
      givenOwn: typeof own = own,
    ) => {
      let carriers: number = 0;
      let placeReads: number = 0;
      let faultReads: number = 0;
      const watched = {
        ...one,
        carriers: new Proxy(one.carriers, {
          get(target, key, receiver): unknown {
            if (typeof key === "string" && /^\d+$/.test(key)) ++carriers;
            return Reflect.get(target, key, receiver);
          },
        }),
        links: {
          ...one.links!,
          faults: new Proxy(one.links!.faults, {
            get(target, key, receiver): unknown {
              if (typeof key === "string" && /^\d+$/.test(key)) ++faultReads;
              return Reflect.get(target, key, receiver);
            },
          }),
        },
      };
      const places: Float64Array = new Proxy(state.places, {
        get(target, key, receiver): unknown {
          if (typeof key === "string" && /^\d+$/.test(key)) ++placeReads;
          return Reflect.get(target, key, receiver);
        },
      });
      const result = readWalls(
        watched,
        givenOwn,
        places,
        state.rigids,
        second,
        0.001,
        { gaps: new Float64Array(0), spots: new Float64Array(0), points: new Map(), facets: new Map() },
        givenPoses,
        givenBoxes,
      );
      return { result, carriers, placeReads, faultReads };
    };
    const plain = read();
    const poses: Float64Array = placeLooseLinks(one, state.places, state.rigids, 0);
    const boxes: Float64Array = boundLooseLinks(one, state.places, state.rigids, 0, poses, one.solids.length);
    const shared = read(poses, boxes);
    assert.deepEqual(shared.result, plain.result);
    assert.equal(shared.carriers, 0);
    assert.equal(shared.faultReads, 0);
    assert.equal(plain.carriers, count);
    assert.equal(plain.faultReads, count);
    assert.equal((plain.placeReads - shared.placeReads) / 3, points,
      JSON.stringify({ plain: plain.placeReads, shared: shared.placeReads }));
    const placements: number = plain.carriers + (plain.placeReads - shared.placeReads) / 3;
    assert.equal(placements, count + points);
    assert.equal(one.links!.links.length, count + points);
    const later = read(undefined, undefined, 0.5);
    const freshLater = read(undefined, undefined, 0.5, {
      activePoints: active, walls: new Map(), solidTreeCache: { tree: null },
    });
    assert.deepEqual(freshLater.result, later.result);
    const undone = read(undefined, undefined, 0);
    assert.deepEqual(undone.result, plain.result);
  });
});
