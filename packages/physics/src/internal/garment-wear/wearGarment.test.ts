import type { IAutoMovieGarmentCut, IAutoMovieGarmentSupport, IAutoMovieGarmentTopology } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsGarment } from "../../garment/AutoMoviePhysicsGarment";
import { createFindingReport } from "../findings/createFindingReport";
import { prepareLoose } from "../loose-simulation/prepareLoose";
import { readSheetPotential } from "../loose-simulation/readSheetPotential";
import { settleLoose } from "../loose-simulation/settleLoose";
import { closeGarmentSeams } from "./closeGarmentSeams";
import { freeGarmentStart } from "./freeGarmentStart";
import { levelGarment } from "./levelGarment";
import { measureGarmentOpening } from "./measureGarmentOpening";
import { openGarmentSeams } from "./openGarmentSeams";
import { placeGarment } from "./placeGarment";
import { prepareGarmentDistance } from "./prepareGarmentDistance";
import { raiseObstacles } from "./raiseObstacles";
import { readGarmentGap } from "./readGarmentGap";
import { readGarmentNear } from "./readGarmentNear";
import { requestGarment } from "./requestGarment";
import { settleGarment } from "./settleGarment";
import { suspendGarment } from "./suspendGarment";
import { visitGarmentStrain } from "./visitGarmentStrain";
import { wearGarment } from "./wearGarment";
import { writeGarmentSheet } from "./writeGarmentSheet";

const point = { x: 0, y: 0 };
const fabric: IAutoMovieGarmentSupport["fabric"] = {
  id: "sheet", density: 2, thickness: 0.001, warp: 200, weft: 200, shear: 20, bending: 1e-5, damping: 0.05,
};
/** A square of cloth of 10 cm in four triangles about its middle. */
const flat = [{ x: -0.05, y: -0.05 }, { x: 0.05, y: -0.05 }, { x: 0.05, y: 0.05 }, { x: -0.05, y: 0.05 }, point];
const patch: IAutoMovieGarmentCut = {
  name: "patch", pattern: { panels: [{ id: "patch", grain: { x: 0, y: 1 }, edges: [] }] }, outlines: [], solution: {}, seams: [],
  density: 2, holds: [], sites: [], folds: [], overlays: [], closures: [],
  // The piece lies level, two centimetres above its support.
  placements: { patch: { pivot: point, translation: { x: 0, y: 0.02, z: 0 }, turn: { x: -90, y: 0, z: 0 } } },
  topology: {
    flat, panels: flat.map(() => "patch"), particles: [0, 1, 2, 3, 4], indices: [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4],
    masses: [1, 1, 1, 1, 2].map((share) => (share * 2 * 0.01) / 6), seams: [], rims: [],
  },
};
/** A block of 40 cm whose top is level at the origin. */
const block = {
  positions: [-0.2, 0.2].flatMap((x) => [-0.4, 0].flatMap((y) => [-0.2, 0.2].flatMap((z) => [x, y, z]))),
  indices: [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3],
  joints: {},
};
const support: IAutoMovieGarmentSupport = { wearer: block, at: { x: 0, y: 0, z: 0 }, clearance: 0.002, stretch: 0.1, fabric };
const left = { x: 1, y: 0, z: 0 };

/** Axes of all that is told of a garment. */
function told(cut: IAutoMovieGarmentCut, given: Partial<IAutoMovieGarmentSupport>): string[] {
  const result = wearGarment(cut, { ...support, ...given }, left);
  return result.success ? [] : [...new Set(result.errors.map(({ axis }) => axis))];
}

test("keeps a touching support when the two fans have distinct physical sources", () => {
  // A second patch meets the square at its far corner. Only the square
  // supports the cloth, and a shared physical corner would split its fan.
  const positions = [-0.2, 0, -0.2, -0.2, 0, 0.2, 0.2, 0, 0.2, 0.2, 0, -0.2,
    0.2, 0, 0.2, 0.2, 0, 0.4, 0.4, 0, 0.2];
  const read = (shared: boolean) => AutoMoviePhysicsGarment.wear(patch, {
    ...support,
    wearer: {
      positions, indices: [0, 1, 2, 0, 2, 3, 4, 5, 6], joints: {},
      physicalVertices: {
        sources: [{ domain: "a", id: 0 }, { domain: shared ? "a" : "b", id: 0 }],
        vertices: [null, null, 0, null, 1, null, null],
      },
    },
  }, left, []);
  const rejected = read(true);
  assert.ok(!rejected.success && rejected.errors.some(({ axis }) => axis === "wearer.indices"));
  const worn = read(false);
  assert.ok(worn.success, JSON.stringify(worn));
  for (let i = 1; i < worn.value.positions.length; i += 3) {
    const y = worn.value.positions[i]!;
    assert.ok(y >= support.clearance && y <= support.clearance + fabric.thickness, String(y));
  }
});

test("accepts a support with a free rim and reports a doubled face without losing the sewn cloth", (): void => {
  const open = { positions: [-0.2, 0, -0.2, -0.2, 0, 0.2, 0.2, 0, 0.2, 0.2, 0, -0.2],
    indices: [0, 1, 2, 0, 2, 3], joints: {} };
  const other = { ...open, indices: [0, 1, 3, 1, 2, 3] };
  const doubled = { ...open, indices: [...open.indices, 0, 1, 2] };
  const read = (wearer: IAutoMovieGarmentSupport["wearer"]) => AutoMoviePhysicsGarment.wear(
    patch, { ...support, wearer }, left, [],
  );
  const solid = read(block);
  assert.ok(solid.success);
  const failures: string[] = [];
  for (const [name, surface] of [["first", open], ["reversed diagonal", other], ["invalid", doubled],
    ["again", open], ["closed", block]] as const) {
    try {
      const result = read(surface);
      assert.ok(result.value);
      assert.equal(result.value.positions.length, 15);
      if (name === "invalid") {
        assert.ok(!result.success);
        assert.ok(result.errors.some((error) => error.axis.startsWith("wearer")));
      } else {
        assert.ok(result.success, JSON.stringify(result));
        if (name === "closed") assert.deepEqual(result, solid);
        for (let i: number = 1; i < 15; i += 3) {
          const y: number = result.value.positions[i]!;
          assert.ok(y >= support.clearance && y <= support.clearance + fabric.thickness, String(y));
        }
      }
    } catch (error) {
      failures.push(`${name}: ${String(error)}`);
    }
  }
  assert.deepEqual(failures, []);
});

test("a patch comes to rest on what lies below it, at the distance that it keeps", (): void => {
  const { value } = wearGarment(patch, support, left);
  assert.ok(value);
  // The clearance, to within the share of the thickness to which its places are asked.
  for (let i: number = 0; i < 5; ++i) {
    const y: number = value.positions[3 * i + 1]!;
    assert.ok(y >= 0.002 && y <= 0.002 + fabric.thickness, `${i}: ${y}`);
  }
});

test("two separated panels close before the joined sheet settles under gravity", (): void => {
  const panel = patch.pattern.panels[0]!;
  const placed = patch.placements.patch!;
  const cut: IAutoMovieGarmentCut = {
    ...patch,
    pattern: { panels: [panel, { ...panel, id: "second" }] },
    placements: {
      patch: placed,
      second: { ...placed, translation: { ...placed.translation, x: 0.11 } },
    },
    topology: {
      ...patch.topology!,
      flat: [...flat, ...flat],
      panels: [...flat.map(() => "patch"), ...flat.map(() => "second")],
      particles: [0, 1, 2, 3, 4, 1, 5, 6, 2, 7],
      indices: [...patch.topology!.indices, ...patch.topology!.indices.map((i) => i + 5)],
      masses: [1, 2, 2, 1, 2, 1, 1, 2].map((share) => (share * 2 * 0.01) / 6),
    },
  };
  // An array-like source is copied once to prepare the nearest-point query
  // and read once more to raise the stationary obstacle for both phases.
  let reads: number = 0;
  const indices: ArrayLike<number> = {
    ...block.indices,
    length: block.indices.length,
    get 0() { ++reads; return block.indices[0]!; },
  };
  const given = { ...support, wearer: { ...block, indices } };
  const result = wearGarment(cut, support, left);
  assert.ok(result.success, JSON.stringify(result));
  assert.deepEqual(wearGarment(cut, given, left), result);
  assert.equal(reads, 2);
  for (let i: number = 1; i < result.value.positions.length; i += 3)
    assert.ok(Math.abs(result.value.positions[i]! - support.clearance) <= fabric.thickness);

  // A single frame cannot cover the required rest interval. The weight stage
  // still finishes, so only the open panels can account for this finding. The
  // sewn copies are one point, so no thickness between them opposes the stitch
  // and every place on the way is known within the tolerance.
  const brief = wearGarment(cut, { ...support, moves: { stitches: 1 / 60 } }, left);
  assert.ok(brief.success, JSON.stringify(brief));
  assert.deepEqual(wearGarment(cut, { ...given, moves: { stitches: 1 / 60 } }, left), brief);
  assert.equal(reads, 4);
  assert.deepEqual(brief.warnings?.map(({ severity, axis }) => [severity, axis]), [["warning", "at"]], JSON.stringify(brief.warnings));
  assert.match(brief.warnings[0]!.reason, /still moves with/u);
  for (let i: number = 1; i < brief.value.positions.length; i += 3)
    assert.ok(Math.abs(brief.value.positions[i]! - support.clearance) <= fabric.thickness);

  // Two millimetres exceed the seam allowance of 1 mm plus 0.25 mm
  // per end. Clearance from an absent surface cannot close this seam.
  const slit: IAutoMovieGarmentCut = {
    ...cut,
    placements: { patch: placed, second: { ...placed, translation: { ...placed.translation, x: 0.102 } } },
  };
  const empty = {
    ...support, wearer: { positions: [], indices: [], joints: {} },
    gravity: { x: 0, y: 0, z: 0 }, moves: { stitches: 1 / 60 },
  };
  const sewn = AutoMoviePhysicsGarment.wear(slit, { ...empty, clearance: fabric.thickness / 2 }, left, []);
  assert.ok(sewn.warnings?.some(({ reason }) => reason.includes("still moves with")));
  assert.deepEqual(AutoMoviePhysicsGarment.wear(slit, empty, left, []), sewn);
});

test("the material chart stays fixed across temporary and retained seam holds", (): void => {
  // A fan of equal 25 cm² triangles. Its centre belongs to every panel.
  // Separating the pieces along X opens a slit at every radial seam.
  const rim = [{ x: 0.1, y: 0 }, { x: 0.05, y: 0.05 }, { x: 0, y: 0.1 },
    { x: -0.05, y: 0.05 }, { x: -0.1, y: 0 }];
  const height: number = 0.02;
  const zero = { x: 0, y: 0, z: 0 };
  const gravity = { ...zero, y: -9.81 };
  const obstacles = [{ ...block, clearance: support.clearance }];
  const surfaces = [prepareGarmentDistance(block, true)];
  const gap: number = readGarmentGap(obstacles, fabric.thickness);
  const solids = raiseObstacles(obstacles, fabric.thickness);
  // Keep the same world positions when the support origin moves up to the rim.
  for (const [count, origin] of [[2, 0], [4, 0], [4, height]] as const) {
    const given = { ...support, at: { ...zero, y: origin }, gravity, moves: { stitches: 1 / 4, weight: 1 / 2 } };
    let grainReads: number = 0;
    const panel = patch.pattern.panels[0]!;
    const panels = Array.from({ length: count }, (_, i) => ({
      ...panel, id: String(i),
      get grain() { ++grainReads; return panel.grain; },
    }));
    const pattern = { panels };
    const topology: IAutoMovieGarmentTopology = {
      flat: panels.flatMap((_, i) => [point, rim[i]!, rim[i + 1]!]),
      panels: panels.flatMap(({ id }) => [id, id, id]),
      particles: panels.flatMap((_, i) => [0, i + 1, i + 2]),
      indices: Array.from({ length: 3 * count }, (_, i) => i),
      masses: [count, 1, ...new Array<number>(count - 1).fill(2), 1]
        .map((share) => share * fabric.density * 0.0025 / 3),
      seams: panels.slice(1).map(({ id }, i) => ({
        id, a: [3 * i, 3 * i + 2], b: [3 * i + 3, 3 * i + 4], notches: [null, null],
      })),
      rims: [{ particles: Array.from({ length: count + 2 }, (_, i) => i),
        names: ["held", ...new Array<string>(count + 1).fill("edge")] }],
    };
    const cut: IAutoMovieGarmentCut = {
      ...patch, pattern, topology, holds: count === 4 ? [{ opening: "held", level: height }] : [],
      placements: Object.fromEntries(panels.map(({ id }, i) => [id, {
        ...patch.placements.patch!, translation: { x: (count - 1 - 2 * i) * 0.006, y: height - origin, z: 0 },
      }])),
    };
    const chart = topology.flat.map(({ x, y }) => ({ x, y }));
    const open = openGarmentSeams(topology, fabric.density, pattern);
    const placed: Float64Array = placeGarment(topology, cut.placements, given.at, left);
    const initial: Float64Array = placed.slice();
    const levels = levelGarment(cut, topology, given.at.y);
    const pins = count === 2 ? suspendGarment(topology, placed, open.copies, surfaces, readGarmentNear(fabric.thickness)) :
      levels.flatMap(({ particle, height }) => open.copies[particle]!.map((copy) => ({ particle: copy, height })));
    assert.equal(pins.filter(({ particle }) => particle % 3 === 0).length, count);
    assert.equal(levels.some(({ particle }) => particle === 0), count === 4);
    for (const level of levels) assert.ok(Math.abs(level.height - origin) < 1e-12);
    const opening = measureGarmentOpening(open.topology, open.stitches, placed)!;
    assert.ok(Math.abs(opening.gap - (count - 1) * 0.012) < 1e-12);
    assert.deepEqual(freeGarmentStart(open.topology, placed, surfaces, fabric.thickness, gap), []);
    const pulled = settleGarment(cut, open.topology, fabric, placed, solids, pins, open.stitches, zero, given.moves.stitches, given.stretch);
    const drawn = pulled.value;
    const remaining = measureGarmentOpening(open.topology, open.stitches, drawn)!;
    assert.ok(remaining.gap < opening.gap);
    const joined = closeGarmentSeams(topology, drawn, open.weights);
    // Equal areas and density give each copy the same share of the join.
    for (const [particle, copies] of open.copies.entries())
      for (let axis: number = 0; axis < 3; ++axis) {
        const total: number = copies.reduce((sum, copy) => sum + drawn[3 * copy + axis]!, 0);
        assert.ok(Math.abs(joined[3 * particle + axis]! - total / copies.length) < 1e-12);
      }
    const freed = joined.slice();
    assert.deepEqual(freeGarmentStart(topology, freed, surfaces, fabric.thickness, gap), []);
    const settled = settleGarment(cut, topology, fabric, freed, solids, levels, [], gravity, given.moves.weight, given.stretch);
    const before: number = grainReads;
    const worn = wearGarment(cut, given, left);
    const reads: number = grainReads - before;
    assert.ok(worn.value);
    assert.deepEqual(worn.value.positions, settled.value);
    assert.deepEqual(open.topology.flat, chart);
    assert.deepEqual(topology.flat, chart);
    const warnings = [pulled, settled].flatMap((stage) => [
      ...(stage.success ? [] : stage.errors.filter(({ kind }) => kind === "undecided")),
      ...(stage.warnings ?? []),
    ]);
    assert.deepEqual((worn.warnings ?? []).map(({ value, reason, fix }) => [value, reason, fix]),
      warnings.map(({ value, reason, fix }) => [value, reason, fix]));
    const strains = [initial, placed, drawn, joined, freed, settled.value].map((pose, stage) => {
      const shape = stage < 3 ? open.topology : topology;
      const ratios: number[] = [];
      assert.ok(visitGarmentStrain(shape, pattern, pose, (face, principal, area, _shear, warp, weft) => {
        assert.equal(face, ratios.length);
        assert.ok(area > 0 && Math.max(warp, weft) <= principal + 1e-12);
        ratios.push(principal);
      }));
      assert.equal(ratios.length, count);
      return Math.max(0, ...ratios.map((ratio) => ratio - 1));
    });
    assert.ok(strains[0]! < 1e-12);
    assert.equal(strains[5], worn.value.extension);
    // Every copy has the same thickness. A gap outside the two distance
    // tolerances must still name the open seam and its strain after sewing.
    const allowance: number = fabric.thickness + 2 * readGarmentNear(fabric.thickness);
    assert.equal(worn.success, remaining.gap <= allowance);
    if (!worn.success) {
      assert.equal(worn.errors.length, 1);
      const error = worn.errors[0]!;
      assert.equal(error.axis, "at");
      assert.ok(error.reason.includes(`${remaining.place} is kept ${remaining.gap} m apart`));
      assert.ok(error.reason.includes(`stretches by ${strains[2]},`));
      assert.ok(error.reason.includes(
        `${strains[1]} before drawing the seams, ${strains[2]} after drawing, ${strains[3]} immediately after joining, ` +
        `${strains[4]} after clearing the joined cloth and ${strains[5]} after settling`,
      ), error.reason);
      assert.equal(error.expected, error.reason);
    }
    // One read per panel to build each of the two sheets. A fitting seam
    // needs only the final strain measurement, a failed one all five.
    assert.equal(reads, count * (worn.success ? 3 : 7));
  }
});

test("stationary sheet forces differentiate the full potential on a stretched and folded patch", (): void => {
  const topology = patch.topology!;
  const start = placeGarment(topology, patch.placements, support.at, left);
  const cloth = writeGarmentSheet(patch, topology, fabric, start, patch.name, topology.particles, []);
  const request = requestGarment(cloth, fabric.thickness, [], [], [], { x: 0, y: -9.81, z: 0 }, 0.5);
  const one = prepareLoose(createFindingReport("potential"), request);
  const { sheet } = one.meshes!.sheets[0]!;
  assert.ok(sheet.folds.length > 0);
  const wear = new Float64Array(sheet.mesh.cells.length);
  const gradient = new Float64Array(start.length);
  const scratch = gradient.slice();
  const places = start.slice();
  places[0]! += 0.003;
  places[13]! += 0.008;
  places[14]! -= 0.002;
  readSheetPotential(one, sheet, places, wear, gradient);
  const h: number = 1e-7;
  for (let k: number = 0; k < places.length; ++k) {
    const at: number = places[k]!;
    places[k] = at + h;
    const above = readSheetPotential(one, sheet, places, wear, scratch);
    places[k] = at - h;
    const below = readSheetPotential(one, sheet, places, wear, scratch);
    places[k] = at;
    const derivative: number = (above - below) / (2 * h);
    assert.ok(Math.abs(derivative - gradient[k]!) < 1e-8, `${k} gave ${gradient[k]} for ${derivative}`);
  }
});

test("stationary support balances the sheet without stepping and a moving leader keeps the dynamic solve", (): void => {
  const topology = patch.topology!;
  const start: Float64Array = placeGarment(topology, patch.placements, support.at, left);
  const sheet = writeGarmentSheet(patch, topology, fabric, start, patch.name, topology.particles, []);
  const obstacles = raiseObstacles([{ ...block, clearance: support.clearance }], fabric.thickness);
  const request = requestGarment(sheet, fabric.thickness, obstacles, [], [], { x: 0, y: -9.81, z: 0 });
  for (const moving of [false, true]) {
    const one = prepareLoose(createFindingReport("support"), request);
    const reader = one.clearance!;
    let calls: number = 0;
    const movers = one.movers.map((mover) => {
      const place = mover.move.place;
      const coefficients = place.coefficients.slice();
      if (moving) coefficients[1] = 1;
      return { ...mover, move: { ...mover.move, place: { ...place, coefficients } } };
    });
    const { state } = settleLoose({
      ...one, movers,
      clearance: {
        ...reader,
        readBatch: (...args) => {
          ++calls;
          return reader.readBatch(...args);
        },
      },
    }, { left: request.most }, true);
    for (let k: number = 1; k < state.places.length; k += 3)
      assert.ok(Math.abs(state.places[k]! - support.clearance) <= fabric.thickness);
    // A flat patch over a level block rests after one step, and the way of the next ones tells it. Each looks once.
    if (moving) assert.ok(calls > 6, String(calls));
    else assert.ok(calls <= 6, String(calls));
  }
});

test("a garment that finds nothing to hang on is given with a warning that tells how fast it moves", (): void => {
  // The block stands aside. Below the garment it would come to rest on it, however far it falls.
  const away = { ...block, positions: block.positions.map((value, k) => (k % 3 === 0 ? value + 10 : value)) };
  const result = wearGarment(patch, { ...support, wearer: away }, left);
  assert.ok(result.success, JSON.stringify(result));
  assert.equal(result.value.positions.length, 15);
  assert.ok(
    result.warnings?.some(({ severity, reason }) => severity === "warning" && /metres per second/u.test(reason)),
    JSON.stringify(result.warnings ?? "no warning"),
  );
});

test("a time to hang that is stated bounds the way of the cloth, and one of nothing is told", (): void => {
  const away = { ...block, positions: block.positions.map((value, k) => (k % 3 === 1 ? value - 10 : value)) };
  // In a twentieth of a second it falls by about 12 mm, less than its size, so it is given as it stands then.
  const { value } = wearGarment(patch, { ...support, wearer: away, moves: { weight: 0.05 } }, left);
  assert.ok(value);
  const fallen: number = 0.02 - value.positions[13]!;
  assert.ok(fallen > 0.005 && fallen < 0.02, `${fallen}`);
  assert.ok(told(patch, { moves: { stitches: 0 } }).includes("moves.stitches"));
});

test("a garment that closes asks which closures are shut, and is worn all the same", (): void => {
  const closed: IAutoMovieGarmentCut = {
    ...patch,
    closures: ["low", "high"].map((id) => ({ id, left: { panel: "patch", point }, right: { panel: "patch", point } })),
  };
  assert.ok(told(closed, {}).includes("fastened"));
  assert.ok(told(closed, { fastened: ["low", "side"] }).includes("fastened"));
  assert.ok(!told(closed, { fastened: ["low"] }).includes("fastened"));
  assert.ok(!told(closed, { fastened: [] }).includes("fastened"));
  assert.ok(wearGarment(closed, support, left).value);
});

test("a cloth of another weight, a clearance inside of it and a negative stretch are told beside a worn garment", (): void => {
  const given = { ...support, fabric: { ...fabric, density: 3 }, clearance: 0, stretch: -1 };
  const result = wearGarment(patch, given, left);
  assert.ok(!result.success);
  const axes: readonly string[] = result.errors.map(({ axis }) => axis);
  for (const axis of ["fabric.density", "clearance", "stretch"]) assert.ok(axes.includes(axis), axis);
  assert.equal(result.value?.positions.length, 15);
});

test("a garment that is only cut is not worn", (): void => {
  const result = wearGarment({ ...patch, density: null, topology: null }, support, left);
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.deepEqual(result.errors.map(({ axis }) => axis), ["density"]);
});

test("a piece turns about the garment's Y, X and Z axes in that order", () => {
  /** Where one metre below and one metre beside the pivot go, as metres to the left, up and to the front. */
  const turned = (turn: IAutoMovieGarmentCut.IPlacement["turn"]): number[] => {
    // The wearer's left is +X, so the front is +Z.
    const placed = placeGarment({ flat: [{ x: 1, y: 1 }, { x: 2, y: 2 }], panels: ["sleeve", "sleeve"] },
      { sleeve: { pivot: { x: 1, y: 2 }, translation: { x: 0, y: 0, z: 0 }, turn } }, { x: 0, y: 0, z: 0 }, left);
    return Array.from(placed, (value) => Math.round(value * 1e9) / 1e9 + 0);
  };
  assert.deepEqual(turned({ y: 0, z: 0 }), [0, -1, 0, 1, 0, 0]);
  // A hanging sleeve comes forward, and its back half goes with it.
  assert.deepEqual(turned({ x: -90, y: 0, z: 0 }), [0, 0, 1, 1, 0, 0]);
  assert.deepEqual(turned({ x: -90, y: 180, z: 0 }), [0, 0, 1, -1, 0, 0]);
  // Then the shoulder raises what still hangs. A sleeve that is forward stays there.
  assert.deepEqual(turned({ y: 0, z: 90 }), [1, 0, 0, 0, 1, 0]);
  assert.deepEqual(turned({ x: -90, y: 0, z: 90 }), [0, 0, 1, 0, 1, 0]);
});

test("a piece that starts deep inside the body is told by its own name", (): void => {
  const buried: IAutoMovieGarmentCut = {
    ...patch, placements: { patch: { ...patch.placements["patch"]!, translation: { x: 0, y: -0.2, z: 0 } } },
  };
  const result = wearGarment(buried, support, left);
  assert.ok(!result.success);
  assert.ok(result.value);
  assert.ok(result.errors.some(({ axis, reason }) => axis === "pieces[patch].placement" && /inside the body/u.test(reason)));
});

test("a piece asks its wearer for the ring that it goes round, and begins flat without it", (): void => {
  const blanket: IAutoMovieGarmentCut = { ...patch, placements: { patch: { ...patch.placements["patch"]!, around: "barrel" } } };
  const result = wearGarment(blanket, support, left);
  assert.ok(!result.success);
  assert.ok(result.value);
  assert.ok(result.errors.some(({ axis, reason }) => axis === "pieces[patch].placement.around" && reason.includes("no ring \"barrel\"")));
});

test("keeps the same assembly holds for flat pieces lying across a named axis", (): void => {
  const placed = patch.placements.patch!;
  const cut: IAutoMovieGarmentCut = {
    ...patch,
    pattern: { panels: [...patch.pattern.panels, { ...patch.pattern.panels[0]!, id: "other" }] },
    placements: {
      patch: placed,
      other: { ...placed, translation: { x: 0.11, y: 0.04, z: 0 } },
    },
    topology: {
      ...patch.topology!,
      flat: [...flat, ...flat],
      panels: [...flat.map(() => "patch"), ...flat.map(() => "other")],
      particles: [0, 1, 2, 3, 4, 1, 5, 6, 2, 7],
      indices: [...patch.topology!.indices, ...patch.topology!.indices.map((i) => i + 5)],
      seams: [{ id: "side", a: [1, 2], b: [5, 8], notches: [null, null] }],
      masses: [1, 2, 2, 1, 2, 1, 1, 2].map((share) => (share * 2 * 0.01) / 6),
    },
  };
  // Both panels are perpendicular to this axis. Neither one can form a strip.
  const line = [{ x: 0, y: -0.4, z: 0 }, { x: 0, y: 0, z: 0 }];
  let reads: number = 0;
  const axis = {
    points: [
      { x: 0.2, y: -0.2, z: 0.2 }, { x: 0.2, y: -0.2, z: -0.2 },
      { x: -0.2, y: -0.2, z: -0.2 }, { x: -0.2, y: -0.2, z: 0.2 },
    ],
    get line(): typeof line {
      ++reads;
      return line;
    },
    front: { x: 0, y: 0, z: 1 },
  };
  const given: IAutoMovieGarmentSupport = {
    ...support, wearer: { ...block, rings: { axis } }, gravity: { x: 0, y: 0, z: 0 },
  };
  const named = (around: string): IAutoMovieGarmentCut => ({
    ...cut, placements: { ...cut.placements, patch: { ...placed, around } },
  });
  const plain = wearGarment(cut, given, left);
  const flatReads: number = reads;
  reads = 0;
  const transverse = wearGarment(named("axis"), given, left);
  assert.equal(reads, 1);
  reads = 0;
  const missing = wearGarment(named("missing"), given, left);
  assert.equal(reads, 1);
  assert.ok(plain.value && transverse.value && missing.value);
  assert.ok(!missing.success);
  assert.ok(missing.errors.some(({ axis }) => axis === "pieces[patch].placement.around"));
  assert.deepEqual(missing.value, plain.value);
  assert.deepEqual(wearGarment(cut, given, left), plain);
  assert.deepEqual(transverse, plain);

  const broken = { points: axis.points, front: axis.front, line: [line[0]!, line[0]!] };
  const wearer = { ...block, rings: { axis, broken, spare: axis } };
  reads = 0;
  const wrapped = AutoMoviePhysicsGarment.wear({
    ...patch,
    placements: { patch: { pivot: point, turn: { y: 0, z: 0 }, translation: { x: 0, y: -0.2, z: 0.3 }, around: "axis" } },
  }, { ...given, wearer }, left, []);
  assert.equal(reads, 2);
  assert.ok(wrapped.success);
  // The centre moves from its flat start towards the front of the block.
  const front: number = wrapped.value.positions[3 * 4 + 2]!;
  assert.ok(front > 0.2 && front < 0.3);
  reads = 0;
  const invalid = AutoMoviePhysicsGarment.wear({
    ...cut,
    placements: {
      patch: { ...placed, around: "missing" },
      other: { ...cut.placements.other!, around: "broken" },
    },
  }, { ...given, wearer }, left, []);
  assert.equal(reads, 2);
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map(({ axis, reason }) => [axis, reason]), [
    ["pieces[patch].placement.around", 'the wearer states no ring "missing", only axis, spare. The piece begins flat'],
    ["pieces[other].placement.around", 'the wearer\'s ring "broken" goes round no line. The piece begins flat'],
    ...(!plain.success ? plain.errors.map(({ axis, reason }) => [axis, reason]) : []),
  ]);
  assert.deepEqual(invalid.value, plain.value);
  assert.deepEqual(invalid.warnings, plain.warnings);
  assert.equal(flatReads, 0);
});

test("a remote stack and a second fabric cannot conceal an open seam between thin pieces", (): void => {
  const labels = ["west", "east", "pad", "stack"];
  const one = patch.pattern.panels[0]!;
  const placed = patch.placements.patch!;
  const square = flat.map(({ x, y }) => ({ x: x / 10, y: y / 10 }));
  const given: IAutoMovieGarmentSupport = {
    ...support, wearer: { positions: [], indices: [], joints: {} },
    gravity: { x: 0, y: 0, z: 0 }, moves: { stitches: 1 / 60, weight: 1 / 60 },
  };
  const lost: number[][] = [];
  for (const thickness of [fabric.thickness, 0.01])
    for (const copies of [1, 22]) {
      // The largest ply count and the heaviest padding occur on different
      // panels. Neither of those panels is sewn to anything.
      const panels = labels.map((id) => id === "pad"
        ? { ...one, id, fabric: { ...fabric, id: "felt", thickness } }
        : { ...one, id });
      const positions = [0, 0.13, -1, 1];
      const cut: IAutoMovieGarmentCut = {
        ...patch,
        pattern: { panels },
        placements: Object.fromEntries(labels.map((id, i) => [id, {
          ...placed, translation: { ...placed.translation, x: positions[i]! },
        }])),
        topology: {
          flat: labels.flatMap(() => square),
          panels: labels.flatMap((id) => square.map(() => id)),
          particles: [0, 1, 2, 3, 4, 1, 5, 6, 2, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17],
          indices: labels.flatMap((_, k) => patch.topology!.indices.map((point) => point + 5 * k)),
          masses: [1, 2, 2, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, copies, copies, copies, copies, 2 * copies]
            .map((share) => share * 2 * 0.0001 / 6),
          plies: labels.flatMap((id) => square.map(() => id === "stack" ? copies : 1)),
          seams: [{ id: "join", a: [1, 2], b: [5, 8], notches: [null, null] }],
          rims: [],
        },
      };
      // The initial separation is 120 mm. Each end can travel at most
      // a quarter edge per step, so 16 steps cannot join two 10 mm panels.
      const result = wearGarment(cut, given, left);
      assert.ok(result.value);
      if (result.success || !result.errors.some(({ axis, reason }) =>
        axis === "at" && reason.includes('the seam at "west"')))
        lost.push([thickness, copies]);
    }
  assert.deepEqual(lost, []);
});
