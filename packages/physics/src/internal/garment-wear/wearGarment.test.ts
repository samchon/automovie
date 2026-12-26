import type { IAutoMovieGarmentCut, IAutoMovieGarmentSupport } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { prepareLoose } from "../loose-simulation/prepareLoose";
import { readSheetPotential } from "../loose-simulation/readSheetPotential";
import { settleLoose } from "../loose-simulation/settleLoose";
import { placeGarment } from "./placeGarment";
import { raiseObstacles } from "./raiseObstacles";
import { requestGarment } from "./requestGarment";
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
  // still finishes, so only the open panels can account for these findings.
  const brief = wearGarment(cut, { ...support, moves: { stitches: 1 / 60 } }, left);
  assert.ok(brief.success, JSON.stringify(brief));
  assert.deepEqual(wearGarment(cut, { ...given, moves: { stitches: 1 / 60 } }, left), brief);
  assert.equal(reads, 4);
  assert.deepEqual(brief.warnings?.map(({ severity, axis }) => [severity, axis]), [
    ["warning", "at"], ["warning", "at"],
  ]);
  assert.match(brief.warnings![0]!.reason, /1 of 1 stretches of time/u);
  assert.match(brief.warnings![1]!.reason, /still moves with/u);
  for (let i: number = 1; i < brief.value.positions.length; i += 3)
    assert.ok(Math.abs(brief.value.positions[i]! - support.clearance) <= fabric.thickness);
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
  const request = requestGarment(sheet, fabric.thickness, obstacles, [], [], { x: 0, y: -9.81, z: 0 }, 0.5);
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
    const state = settleLoose({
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
    if (moving) assert.ok(calls > 3, String(calls));
    else assert.ok(calls <= 3, String(calls));
  }
});

test("a garment that finds nothing to hang on is given with a warning that tells how fast it moves", (): void => {
  const away = { ...block, positions: block.positions.map((value, k) => (k % 3 === 1 ? value - 10 : value)) };
  const result = wearGarment(patch, { ...support, wearer: away }, left);
  assert.ok(result.success, result.success ? "" : result.errors[0]!.reason);
  assert.equal(result.value.positions.length, 15);
  assert.ok(result.warnings?.some(({ severity, reason }) => severity === "warning" && /metres per second/u.test(reason)));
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
