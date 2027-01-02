import assert from "node:assert/strict";

import { AutoMovieGeometryGarment, AutoMovieGeometryMath, AutoMovieGeometryResultOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieDressing,
  IAutoMovieGarmentCoverage,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentSolver,
  IAutoMovieGarmentStretchFit,
  IAutoMovieModelProducts,
  IAutoMovieWorkObserver,
} from "@automovie/interface";
import { AutoMoviePhysicsGarment } from "../../garment/AutoMoviePhysicsGarment";
import { expectTypeOf, test } from "vitest";

import * as publicBindDressingFit from "../../garment/bindDressingFit";
import * as publicCoverDressing from "../../garment/coverDressing";
import * as publicInstallGarmentWear from "../../garment/installGarmentWear";
import * as publicPlaceDressingLayers from "../../garment/placeDressingLayers";
import * as publicPrepareDressingCoverage from "../../garment/prepareDressingCoverage";
import { AutoMoviePhysicsDressing } from "../../index";
import type { UpdateDressing } from "./UpdateDressing";
import { bindDressingFit } from "./bindDressingFit";
import { coverDressing } from "./coverDressing";
import { installGarmentWear } from "./installGarmentWear";
import { garmentStretchAdmitted } from "./garmentStretchAdmitted";
import { measureDressingCoverage } from "./measureDressingCoverage";
import { placeDressingLayers } from "./placeDressingLayers";
import { prepareDressingCoverage } from "./prepareDressingCoverage";

test("the public Dressing namespace forwards all five callable implementations", () => {
  const expected = { bindDressingFit, coverDressing, installGarmentWear, placeDressingLayers, prepareDressingCoverage };
  expectTypeOf<AutoMoviePhysicsDressing.UpdateDressing>().toEqualTypeOf<UpdateDressing>();
  expectTypeOf(AutoMoviePhysicsDressing).toMatchTypeOf<typeof expected>();
  expectTypeOf(expected).toMatchTypeOf<typeof AutoMoviePhysicsDressing>();
  assert.equal(AutoMoviePhysicsDressing.bindDressingFit, publicBindDressingFit.bindDressingFit);
  assert.equal(AutoMoviePhysicsDressing.coverDressing, publicCoverDressing.coverDressing);
  assert.equal(AutoMoviePhysicsDressing.installGarmentWear, publicInstallGarmentWear.installGarmentWear);
  assert.equal(AutoMoviePhysicsDressing.placeDressingLayers, publicPlaceDressingLayers.placeDressingLayers);
  assert.equal(AutoMoviePhysicsDressing.prepareDressingCoverage, publicPrepareDressingCoverage.prepareDressingCoverage);
  const registered: string[] = [];
  const install = AutoMoviePhysicsDressing.installGarmentWear({
    register(definition) {
      registered.push(definition.name);
      return (context, key) => definition.execute(context, key);
    },
  }, AutoMoviePhysicsGarment);
  assert.equal(typeof install, "function");
  assert.deepEqual(registered, ["human.bearing", "human.worn"]);
  for (const name of Object.keys(expected) as (keyof typeof expected)[]) {
    assert.equal(typeof AutoMoviePhysicsDressing[name], "function");
    assert.equal(AutoMoviePhysicsDressing[name], expected[name]);
  }
});

const wearer: IAutoMovieModelProducts["wearer"] = {
  positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2],
  joints: {
    leftUpperLeg: { x: 1, y: 0, z: 0 }, rightUpperLeg: { x: -1, y: 0, z: 0 },
    leftUpperArm: { x: 1, y: 1, z: 0 }, rightUpperArm: { x: -1, y: 1, z: 0 },
  },
};
const HIPS: IAutoMovieGarmentCoverage.IBound["from"] = ["leftUpperLeg", "rightUpperLeg"];
const part: IAutoMovieGarmentCoverage.IPart = {
  bounds: [
    { type: "beyond", from: HIPS, to: ["leftUpperArm", "rightUpperArm"], share: 0 },
    { type: "before", from: HIPS, to: ["leftUpperLeg"], share: 1 },
  ],
};
const coverage: IAutoMovieGarmentCoverage = {
  standoff: { minimum: 0.25, maximum: 0.5 },
  regions: [{ name: "front", by: ["panel"], parts: [part, part] }],
};
const layer: IAutoMovieGarmentStretchFit.ILayer = {
  name: "panel", indices: [0, 1, 2], positions: new Float64Array(9),
  color: { r: 1, g: 0, b: 0, a: null, hex: "#ff0000" },
};

test("binding, first valid coverage read and repeated posed refits have distinct costs", () => {
  let neutral = 0, base = 0, drawn = 0;
  const observe = (values: number[], read: () => void) => new Proxy(values, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key)) read();
      return Reflect.get(target, key, receiver);
    },
  });
  const positions = observe(Array.from(wearer.positions), () => ++neutral);
  const cloth = observe([0, 0, 0.25, 1, 0, 0.25, 0, 1, 0.25], () => ++drawn);
  const panel = {
    ...layer,
    get positions() { ++base; return Float64Array.from(wearer.positions); },
  };
  const read = AutoMoviePhysicsDressing.prepareDressingCoverage({ ...wearer, positions }, [panel], coverage);
  assert.deepEqual([neutral, base, drawn], [0, 0, 0]);
  assert.equal(read(wearer.positions, []).regions[0]!.reason, "Incompatible draw buffers.");
  assert.deepEqual([neutral, base, drawn], [0, 0, 0]);
  for (const [i, height] of [0.25, 0.25, 0.75, 0.25].entries()) {
    cloth[2] = cloth[5] = cloth[8] = height;
    const report = read(wearer.positions, [cloth]);
    assert.deepEqual([neutral, base, drawn], [9, 1, 9 * (i + 1)]);
    assert.equal(report.success, height === 0.25);
    const fresh = AutoMoviePhysicsDressing.prepareDressingCoverage(wearer,
      [{ ...layer, positions: Float64Array.from(wearer.positions) }], coverage);
    assert.deepEqual(report, fresh(wearer.positions, [[0, 0, height, 1, 0, height, 0, 1, height]]));
  }
});

test("flat layers with the same chart name keep their own oriented normals", (): void => {
  const flat = (yaw: number): IAutoMovieGarmentCut => ({
    name: "patch", pattern: { panels: [] }, outlines: [], solution: {}, seams: [], closures: [],
    density: 1, holds: [], sites: [], folds: [], overlays: [],
    placements: {
      panel: { pivot: { x: 0, y: 0 }, translation: { x: 0, y: 0, z: 0 }, turn: { y: yaw, z: 0 } },
    },
    topology: {
      flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
      panels: ["panel", "panel", "panel"], particles: [0, 1, 2], indices: [0, 1, 2],
      masses: [1 / 6, 1 / 6, 1 / 6], seams: [], rims: [],
    },
  });
  const inner: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer> = {
    id: "panel", garment: { type: "reference", target: "garment", id: "cut" }, color: "#ff0000",
    fabric: { id: "sheet", density: 1, thickness: 0.002, warp: 1, weft: 1, shear: 1, bending: 1, damping: 0, friction: 0.5 },
    at: { x: 0, y: 0, z: 0.25 }, clearance: 0.001, stretch: 0,
  };
  const outer = { ...inner, id: "outer", at: { x: 0, y: 0, z: 4 } };
  const placed = placeDressingLayers(wearer, [inner, outer], [flat(0), flat(90)], {});
  assert.ok(placed.success);
  assert.equal(placed.value.length, 2);
  const turned = placeDressingLayers(wearer, [outer], [flat(90)], {});
  assert.ok(turned.success);
  assert.deepEqual(placed.value[1]!.surface.mesh, turned.value[0]!.surface.mesh);
  for (const [i, entry] of placed.value.entries()) {
    const normals = entry.surface.mesh.normals!;
    assert.equal(normals.length, 9);
    assert.ok(normals[i === 0 ? 2 : 0]! > 1 - 4 * Number.EPSILON);
    for (let j = 3; j < normals.length; ++j) assert.equal(normals[j], normals[j % 3]);
  }
  const fit = (): IAutoMovieGarmentStretchFit => {
    const result = bindDressingFit(wearer, [inner], [placed.value[0]!], coverage);
    assert.ok(result.success);
    return result.value;
  };
  const draw: Float32Array = new Float32Array(9);
  const moved: number[] = Array.from(wearer.positions, (v, i) => i % 3 === 0 ? v + 2 : v);
  // The panel uses three number indices and reads and writes nine doubles.
  // The skin uses Uint32 indices, so its triangle has a different debit.
  let panels: number = 0;
  const observer: IAutoMovieWorkObserver = {
    debit(resource, count) {
      if (resource === "traversed" && count === (3 + 9 + 9) * 8) ++panels;
    },
    reserve: () => () => {},
  };
  const bound = fit();
  const rest = bound.update(wearer.positions, [draw], false, undefined, observer);
  assert.ok(rest.success);
  assert.equal(panels, 1);
  const changed = bound.update(moved, [draw]);
  assert.ok(changed.success);
  assert.equal(draw[0], 2);
  panels = 0;
  assert.deepEqual(fit().update(moved, [draw], false, undefined, observer), changed);
  assert.equal(panels, 2);
  assert.deepEqual(bound.update(wearer.positions, [draw]), rest);
  assert.equal(draw[0], 0);
});

test("public coverage rereads an aliased panel after its base split", (): void => {
  let reads: number = 0;
  const coordinates = new Float64Array([0, 0, 0.25, 1, 0, 0.25, 0, 1, 0.25]);
  const positions: Float64Array = new Proxy(coordinates, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key) && ++reads === 10)
        target[2] = target[5] = target[8] = 0.75;
      return Reflect.get(target, key, target);
    },
  });
  const read = prepareDressingCoverage(wearer, [{ ...layer, positions }], coverage);
  const report = read(wearer.positions, [positions]);
  assert.equal(reads, 18);
  assert.equal(report.success, false);
  assert.equal(report.regions[0]!.uncovered, 0.5);
  coordinates[2] = coordinates[5] = coordinates[8] = 0.25;
  assert.ok(read(wearer.positions, [positions]).success);
});

test("empty placement skips body and branch reads but preserves axis and deviation findings", () => {
  const unused = {
    ...wearer,
    get positions(): never { throw new Error("unused body"); },
    get obstacles(): never { throw new Error("unused branches"); },
  };
  const place = (body: IAutoMovieModelProducts["wearer"], deviation?: number) =>
    AutoMoviePhysicsDressing.placeDressingLayers(body, [], [], {}, undefined, undefined, [], deviation);
  assert.deepEqual(place(unused), { success: true, value: [] });
  const warning = place(unused, -1);
  assert.ok(warning.success);
  assert.equal(warning.warnings?.length, 1);
  assert.equal(warning.warnings?.[0]?.severity, "warning");
  const invalid = place({ ...wearer, pairs: [["leftUpperLeg", "leftUpperLeg"]] }, -1);
  assert.ok(!invalid.success);
  assert.equal(invalid.errors.length, 1);
  assert.deepEqual(invalid.value, []);
});

test("a nearly parallel skin triangle keeps its closed normal standoff", () => {
  const e = 2 ** -26;
  // The cross product is exactly (0,0,-e²). Its magnitude is too small
  // to certify a narrow prism from the general edge error bound.
  const skin = Float64Array.of(0, 0, 0, 1 + e, 1, 0, 1, 1 - e, 0);
  const read = AutoMoviePhysicsDressing.prepareDressingCoverage(
    wearer, [{ ...layer, positions: skin }], coverage,
  );
  for (const z of [-0.25, -0.5, -0.5 - 2 ** -53, -0.25]) {
    const draw = skin.map((value, i) => i % 3 === 2 ? z : value);
    const report = read(skin, [draw]);
    assert.equal(report.regions[0]!.required, e * e / 2);
    assert.equal(report.success, z >= -0.5);
  }
});

test("complete direct coverage still validates a later panel on replay and undo", () => {
  const layers = ["first", "second"].map((name) => ({ ...layer, name, positions: Float64Array.from(wearer.positions) }));
  const requirements = {
    ...coverage, regions: [{ ...coverage.regions[0]!, by: ["first", "second"] }],
  };
  const prepare = () => AutoMoviePhysicsDressing.prepareDressingCoverage(wearer, layers, requirements);
  const read = prepare();
  const first = Float32Array.of(0, 0, 0.25, 1, 0, 0.25, 0, 1, 0.25);
  const second = first.slice();
  for (const z of [0.25, 0.25, Infinity, 0.25, 0.75, 0.25]) {
    second[8] = z;
    const buffers = [first, second];
    const result = read(wearer.positions, buffers);
    assert.deepEqual(result, prepare()(wearer.positions, buffers));
    assert.equal(result.success, z !== Infinity);
    if (z === Infinity) assert.equal(result.regions[0]!.reason, "Nonfinite garment triangle.");
    else {
      const contributors: string[] = [];
      assert.ok(read(wearer.positions, buffers, (_face, name) => contributors.push(name)).success);
      assert.deepEqual(contributors, ["first"]);
    }
  }
});

test("direct coverage compares every posed corner and invalidates a changed panel or skin", () => {
  const prepare = () => AutoMoviePhysicsDressing.prepareDressingCoverage(
    wearer, [{ ...layer, positions: Float64Array.from(wearer.positions) }], coverage,
  );
  const read = prepare();
  const skin = Float64Array.from(wearer.positions);
  const draw = Float32Array.of(0, 0, 0.25, 1, 0, 0.25, 0, 1, 0.25);
  let operations = 0, traversed = 0;
  const work: IAutoMovieWorkObserver = {
    debit(resource, count = 1) {
      if (resource === "operations") operations += count;
      if (resource === "traversed") traversed += count;
    },
    reserve: () => () => {},
  };
  const measure = (success: boolean) => {
    operations = traversed = 0;
    const report = read(skin, [draw], undefined, undefined, work);
    assert.equal(report.success, success);
    assert.deepEqual(report, prepare()(skin, [draw]));
    return { operations, traversed };
  };
  const cold = measure(true);
  // Two index triples, nine doubles and nine floats, each compared
  // against nine retained doubles. No refit or clip on a direct hit.
  const hit = { operations: 18, traversed: 6 * 8 + 9 * (8 + 4 + 8 + 8) };
  assert.ok(cold.operations > hit.operations && cold.traversed > hit.traversed);
  assert.deepEqual(measure(true), hit);
  const calls: [number, string][] = [];
  assert.ok(read(skin, [draw], (i, name) => calls.push([i, name])).success);
  assert.deepEqual(calls, [[0, "panel"]]);
  draw[8] = Infinity;
  measure(false);
  draw[8] = 0.25;
  assert.deepEqual(measure(true), hit);
  draw[8] = 0.75;
  assert.ok(measure(false).operations > hit.operations);
  draw[8] = 0.25;
  assert.ok(measure(true).operations > hit.operations);
  assert.deepEqual(measure(true), hit);
  skin[6] = -1;
  assert.ok(measure(false).operations > hit.operations);
  skin[6] = 0;
  assert.deepEqual(measure(true), hit);
});

test.each([false, true])("drawn clearance follows rounded lower membership with equal count %s", (swap) => {
  checkDrawnMembership(swap, 1);
});

test.each([false, true])("negative drawn heights round into the margin with equal count %s", (swap) => {
  checkDrawnMembership(swap, -1);
});

function checkDrawnMembership(swap: boolean, sign: number): void {
  // The ulp above one is 2^-23 in binary32. The half-ulp tie rounds to one.
  const gap = 2 ** -22;
  const margin = gap + 2 ** -27;
  const upper = sign * (swap ? 1 + 2 ** -24 : 1);
  const heights = swap ? [upper + sign * margin, sign * (1 - gap), upper] : [sign * (1 - gap - 2 ** -26), upper];
  const indices = [0, 1, 2];
  const cut: IAutoMovieGarmentCut = {
    name: "patch", pattern: { panels: [] }, outlines: [], solution: {}, seams: [], closures: [],
    density: 1, holds: [], sites: [], folds: [], overlays: [],
    placements: { panel: { pivot: { x: 0, y: 0 }, translation: { x: 0, y: 0, z: 0 }, turn: { y: 0, z: 0 } } },
    topology: {
      flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
      panels: ["panel", "panel", "panel"], particles: indices, indices, masses: [1, 1, 1], seams: [], rims: [],
    },
  };
  const declared: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer>[] = heights.map((z, i) => ({
    id: "sheet" + i, garment: { type: "reference", target: "garment", id: "cut" }, color: "#ff0000",
    fabric: { id: "cloth", density: 1, thickness: margin, warp: 1, weft: 1, shear: 1, bending: 1, damping: 0, friction: 0 },
    at: { x: 0, y: 0, z }, clearance: margin / 2, stretch: 0,
  }));
  const placed: IAutoMovieModelProducts.ILayer[] = declared.map((support, i) => {
    const z = heights[i]!;
    return {
      id: support.id, support, origin: { x: 0, y: 0, z }, stance: [], cut,
      surface: { domain: support.id, step: 0, bounds: null,
        mesh: { positions: [0, 0, z, 1, 0, z, 0, 1, z], indices, normals: null, uvs: null, skin: null } },
    };
  });
  // Parallel congruent triangles have exactly their absolute Z difference as distance.
  const lower = heights.slice(0, -1);
  const members = (z: number, rows: number[]) => rows.filter((h) => Math.abs(h - z) <= margin);
  assert.deepEqual(members(upper, lower), swap ? [upper + sign * margin] : []);
  assert.deepEqual(members(Math.fround(upper), lower.map(Math.fround)), [sign * (1 - gap)]);
  const calls: number[][] = [];
  const solver: IAutoMovieGarmentSolver = {
    ...AutoMoviePhysicsGarment,
    prepareClearance({ under }) {
      const levels = under.map(({ positions }) => positions[2]!);
      return { success: true, value(pose) {
        calls.push([pose[2]!, ...levels]);
        return levels.some((z) => Math.abs(z - pose[2]!) < margin)
          ? AutoMovieGeometryResultOperations.refuseGeometry("measurement", "rounded overlap",
            { path: "cloth", value: pose[2]!, expected: "separated parallel layers", fix: "Increase the gap." }).errors
          : null;
      } };
    },
  };
  const bind = () => AutoMoviePhysicsDressing.bindDressingFit(wearer, declared, placed, undefined,
    undefined, undefined, solver).value;
  const bound = bind();
  const observations = [];
  for (const shift of [0, -sign, 0]) {
    const skin = Array.from(wearer.positions, (v, i) => i % 3 === 2 ? v + shift : v);
    const run = (fit: IAutoMovieGarmentStretchFit) => {
      calls.length = 0;
      const buffers = heights.map(() => new Float32Array(9));
      const report = fit.update(skin, buffers);
      return { report, buffers, calls: calls.slice() };
    };
    const actual = run(bound);
    const fresh = run(bind());
    assert.deepEqual(actual.report, fresh.report);
    assert.deepEqual(actual.buffers, fresh.buffers);
    observations.push(fresh);
  }
  assert.deepEqual(observations[0], observations[2]);
  assert.equal(observations[1]!.report.success, true);
  const covered = AutoMoviePhysicsDressing.coverDressing({
    neutral: wearer, declared, placed, coverage: undefined, vertices: undefined,
  }, solver);
  assert.deepEqual(observations[0]!.calls, [...(swap ? [[upper, upper + sign * margin]] : []), [sign, sign * (1 - gap)]]);
  assert.deepEqual(observations[0]!.report.findings, ["sheet" + lower.length + ": rounded overlap"]);
  assert.equal(covered.success, false);
  assert.equal(covered.value.layers, placed);
}


test("coverage prepares only a requested panel, once, and refits it on every draw", (): void => {
  const reads: string[] = [];
  const panel = (name: string): IAutoMovieGarmentStretchFit.ILayer => ({
    ...layer, name,
    get positions(): Float64Array {
      reads.push(name);
      return Float64Array.from(wearer.positions);
    },
  });
  const layers = [panel("panel"), panel("spare")];
  const draw = new Float32Array([0, 0, 0.25, 1, 0, 0.25, 0, 1, 0.25]);
  const blank = prepareDressingCoverage(wearer, layers, { ...coverage, regions: [] });
  const read = AutoMoviePhysicsDressing.prepareDressingCoverage(wearer, layers, coverage);
  assert.deepEqual(blank(wearer.positions, [draw, draw]).regions, []);
  assert.equal(read(wearer.positions, []).regions[0]!.reason, "Incompatible draw buffers.");
  assert.deepEqual(reads, []);
  assert.ok(read(wearer.positions, [draw, draw]).success);
  assert.equal(read(wearer.positions, [wearer.positions, draw]).regions[0]!.uncovered, 0.5);
  assert.ok(read(wearer.positions, [draw, draw]).success);
  assert.deepEqual(reads, ["panel"]);
});

test.each([32, 64])("coverage reads each drawn corner once for %i faces, including failed refits", (count): void => {
  const indices: number[] = Array.from({ length: 3 * count }, (_, i) => i);
  const positions = Array.from({ length: 9 * count }, (_, i) =>
    i % 3 === 2 ? 0.25 : wearer.positions[i % 9]!);
  const regions = ["first", "second"].map((name) => ({ name, by: ["panel"], parts: [part] }));
  // A collapsed rest panel has no useful split. The first draw supplies it.
  const read = prepareDressingCoverage(wearer, [{
    ...layer, indices, positions: new Float64Array(positions.length),
  }], { ...coverage, regions });
  const broken: number[] = positions.slice();
  broken[2] = Infinity;
  const visits: number[] = [];
  for (const draw of [positions, broken, positions]) {
    let reads: number = 0;
    const buffer = new Proxy(draw, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const hits: string[] = [];
    const report = read(wearer.positions, [buffer], (_, name) => hits.push(name));
    const success: boolean = draw !== broken;
    assert.deepEqual(report, {
      success,
      regions: regions.map(({ name }) => ({
        name, success, required: success ? 0.5 : 0, uncovered: 0, unresolved: 0,
        reason: success ? null : "Nonfinite garment triangle.",
      })),
    });
    assert.deepEqual(hits, success ? ["panel", "panel"] : []);
    visits.push(reads);
  }
  assert.ok(visits.every((reads) => reads <= positions.length), JSON.stringify(visits));
});

test.each([32, 64])("coverage rejects %i remote triangles by their first separated coordinate", (count): void => {
  // Only the original triangle is selected. The other vertices can still
  // support a hollow, so their distance from the cloth matters.
  const positions: number[] = Array.from(wearer.positions);
  const indices: number[] = [0, 1, 2];
  for (let i = 0; i < count; ++i) {
    const at: number = positions.length / 3;
    positions.push(3 + i, 0, 0, 4 + i, 0, 0, 3 + i, 1, 0);
    indices.push(at, at + 1, at + 2);
  }
  const read = prepareDressingCoverage(
    { ...wearer, indices, positions }, [layer], coverage, new Set([0]),
  );
  let remote: number = 0;
  const skin = new Proxy(positions, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key) && Number(key) >= 9) ++remote;
      return Reflect.get(target, key, receiver);
    },
  });
  // Keep the hit within the 50 mm reporting distance.
  const report = read(skin, [[0, 0, 0.03125, 1, 0, 0.03125, 0, 1, 0.03125]]);
  assert.deepEqual(report, {
    success: false,
    regions: [{
      name: "front", success: false, required: 0.5, uncovered: 0.5, unresolved: 0,
      reason: null, bare: { at: { x: 1 / 3, y: 1 / 3, z: 0 }, gap: 0.03125 },
    }],
  });
  assert.ok(remote <= 3 * count, String(remote));
});

test("an uncovered face reuses each drawn triangle and takes the first equally near cloth", (): void => {
  for (const count of [32, 64]) for (const first of [-0.03125, 0.03125]) {
    const indices: number[] = Array.from({ length: 3 * count }, (_, i) => i);
    const positions = Float64Array.from({ length: 9 * count }, (_, i) =>
      i % 3 < 2 ? wearer.positions[i % 9]! : i < 9 ? first : -first);
    const read = prepareDressingCoverage(wearer, [{ ...layer, indices, positions }], coverage);
    let reads: number = 0;
    const buffer: number[] = Array.from(positions);
    for (let i: number = 0; i < buffer.length; ++i)
      Object.defineProperty(buffer, i, { get() { ++reads; return positions[i]; } });
    let detail = "";
    const report = read(wearer.positions, [buffer], undefined, (_index, _face, _depth, text) => { detail = text; });
    assert.equal(report.success, false);
    assert.equal(report.regions[0]!.bare!.gap, first);
    assert.match(detail, /panel triangle 0 faces out/u);
    assert.equal(reads, 9 * count);
  }
});

test("coverage uses the actual draw buffers, accepts closed standoff and never doubles area", (): void => {
  function read(depth: number, tip: number = depth): IAutoMovieGarmentStretchFit.IRegion {
    const draw: Float32Array = new Float32Array([0, 0, depth, 1, 0, depth, 0, 1, tip]);
    return measureDressingCoverage(wearer, wearer.positions, [layer, layer], [draw, draw], coverage).regions[0]!;
  }
  assert.deepEqual(read(0.25), {
    name: "front", success: true, required: 0.5, uncovered: 0, unresolved: 0, reason: null,
  });
  assert.ok(read(0.5).success);
  assert.equal(read(0.5 + AutoMovieGeometryMath.pow(2, -24)).uncovered, 0.5);
  assert.equal(read(-0.25).uncovered, 0.5);
  // Only the triangle above the halfway line lies outside the slab.
  assert.deepEqual(read(0.25, 0.75), {
    name: "front", success: false, required: 0.5, uncovered: 0.125, unresolved: 0, reason: null,
    bare: { at: { x: 1 / 3, y: 1 / 3, z: 0 }, gap: null },
  });
  assert.equal(read(0, 0.5).uncovered, 0.375);
});

test.each([
  // [height of the cloth, its end short of the skin's, gap told], metres
  ["too close", 0.0004, 0, 0.0004],
  ["inside of the skin", -0.0006, 0, -0.0006],
  ["too far", 0.006, 0, 0.006],
  ["not over it", 0.001, 0.02, null],
] as const)("bare skin tells its place and that the cloth is %s", (_, height, early, expected): void => {
  // Two triangles of skin 3 cm wide, of which the cloth over the second one is at fault.
  const skin: number[] = [0, 0, 0, 0.03, 0, 0, 0, 0.03, 0, 0.04, 0, 0, 0.07, 0, 0, 0.04, 0.03, 0];
  const cloth: number[] = [-0.01, -0.01, 0.001, 0.06, -0.01, 0.001, -0.01, 0.06, 0.001,
    0.035 - early, -0.01, height, 0.1 - 4 * early, -0.01, height, 0.035 - early, 0.06 - early, height];
  const { regions: [region] } = measureDressingCoverage({ ...wearer, positions: skin, indices: [0, 1, 2, 3, 4, 5] }, skin,
    [{ ...layer, indices: [0, 1, 2, 3, 4, 5] }], [cloth], { ...coverage, standoff: { minimum: 0.0005, maximum: 0.005 } });
  assert.equal(region!.success, false);
  const { at, gap } = region!.bare!;
  assert.ok(Math.abs(at.x - 0.05) < 1e-12 && Math.abs(at.y - 0.01) < 1e-12 && at.z === 0, JSON.stringify(at));
  if (expected === null) assert.equal(gap, null);
  else assert.ok(Math.abs(gap! - expected) < 1e-12, `${gap}`);
});

test("a cloth over the centre can miss the entire required corner", (): void => {
  const corner: IAutoMovieGarmentCoverage.IPart = {
    bounds: [{ type: "beyond", from: HIPS, to: ["leftUpperLeg"], share: 0.75 }],
  };
  const read = prepareDressingCoverage(wearer, [layer], {
    regions: [{ name: "tip", by: ["panel"], parts: [corner, corner] }],
    standoff: { minimum: 0, maximum: 1 / 64 },
  }, new Set([1]));
  // On x + y <= 1 the cut x >= 3/4 leaves a right triangle with legs 1/4.
  const near = (x: number, y: number): number[] => [x, y, 1 / 64];
  const middle: number[] = [...near(0, 0), ...near(0.75, 0), ...near(0, 0.75)];
  const tip: number[] = [...near(0.75, 0), ...near(1, 0), ...near(0.75, 0.25)];
  const descriptions: string[] = [];
  for (const [cloth, covered] of [[middle, false], [tip, true]] as const) {
    const report = read(wearer.positions, [cloth], undefined, (_i, _face, _depth, detail) => descriptions.push(detail));
    const region = report.regions[0]!;
    assert.equal(report.success, covered);
    assert.equal(region.required, 1 / 32);
    assert.equal(region.uncovered, covered ? 0 : 1 / 32);
    assert.equal(region.unresolved, 0);
    if (!covered) assert.equal(region.bare!.gap, 1 / 64);
  }
  assert.equal(descriptions.length, 1);
  assert.match(descriptions[0]!, /1 selected.*centre is outside the required area/u);

  // Ask for the whole triangle instead. Both layers are equally near at
  // the centre. The first eligible one wins, despite its reversed face.
  const whole = prepareDressingCoverage(wearer, [
    { ...layer, name: "unrelated" }, { ...layer, name: "lining", indices: [0, 2, 1] }, layer,
  ], {
    regions: [{ name: "all", by: ["panel", "lining"], parts: [part] }],
    standoff: { minimum: 0, maximum: 1 / 64 },
  });
  const partly = whole(wearer.positions, [tip, middle, middle], undefined,
    (_i, _face, _depth, detail) => descriptions.push(detail));
  assert.equal(partly.regions[0]!.uncovered, 7 / 32);
  assert.equal(partly.regions[0]!.bare!.gap, 1 / 64);
  assert.match(descriptions[1]!, /centre is in the required area outside the uncovered part\. lining triangle 0 faces in/u);
});

test.each([false, true])("an uncovered corner reports its own normal with distant cloth %s", (distant) => {
  const corner: IAutoMovieGarmentCoverage.IPart = {
    bounds: [{ type: "beyond", from: HIPS, to: ["leftUpperLeg"], share: 0.75 }],
  };
  const read = prepareDressingCoverage(wearer, [layer, { ...layer, name: "edge" }], {
    regions: [{ name: "tip", by: ["panel", "edge"], parts: [corner] }],
    standoff: { minimum: 0, maximum: 1 / 64 },
  });
  const centre = [0, 0, 1 / 64, 0.75, 0, 1 / 64, 0, 0.75, 1 / 64];
  const tip = [0.75, 0, 1 / 32, 1, 0, 1 / 32, 0.75, 0.25, 1 / 32];
  const descriptions: string[] = [];
  const buffers = [centre, distant ? tip : centre];
  const report = read(wearer.positions, buffers, undefined, (_i, _face, _depth, detail) => descriptions.push(detail));
  assert.deepEqual(report, read(wearer.positions, buffers));
  const region = report.regions[0]!;
  assert.equal(region.success, false);
  assert.equal(region.uncovered, 1 / 32);
  assert.equal(region.unresolved, 0);
  assert.deepEqual(region.bare, { at: { x: 1 / 3, y: 1 / 3, z: 0 }, gap: 1 / 64 });
  // The required corner has vertices (3/4, 0), (1, 0) and (3/4, 1/4).
  const point = /Uncovered sample at \(([^)]+)\)/u.exec(descriptions[0]!);
  assert.ok(point, descriptions[0]);
  const [x, y, z] = point[1]!.split(", ").map(Number);
  assert.ok(Math.abs(x! - 5 / 6) <= Number.EPSILON);
  assert.ok(Math.abs(y! - 1 / 12) <= Number.EPSILON);
  assert.equal(z, 0);
  assert.match(descriptions[0]!, distant
    ? /signed cloth gap 0\.03125 m\. edge triangle 0 faces out/u
    : /Uncovered sample .*No nearby cloth face on the normal/u);
});

test("the bare triangle keeps its skin ordinal and the depth allowed for an outward bridge", (): void => {
  // A floor between two walls. The hull of their upper edges is two units over the floor.
  const unit = 1 / 1024;
  const walls = [-8, 8].flatMap((x) => [x, -8, -2, x, 8, -2, x, 8, 2, x, -8, 2]);
  const positions = [...walls, 0, 0, 0, 1, 0, 0, 0, 1, 0].map((n) => n * unit);
  const indices = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 8, 9, 10];
  const faces: [number, number][] = [];
  const read = prepareDressingCoverage(
    { ...wearer, positions, indices },
    [{ ...layer, indices, positions: Float64Array.from(positions) }],
    { ...coverage, standoff: { minimum: unit, maximum: 4 * unit } },
    new Set([8]),
  );
  for (const [height, reverse] of [[6, false], [7, false], [6, true]] as const) {
    const end = reverse ? [0, 1, height, 1, 0, height] : [1, 0, height, 0, 1, height];
    const cloth = [...walls, 0, 0, height, ...end].map((n) => n * unit);
    const report = read(positions, [cloth], undefined, (region, triangle, depth, detail) => {
      // The wall planes are dyadic. Allow one binary64 step at metre scale for the hull normal.
      assert.ok(Math.abs(depth - 2 * unit) <= Number.EPSILON, String(depth));
      faces.push([region, triangle]);
      assert.ok(detail.includes(`triangle 4 faces ${reverse ? "in" : "out"} with a limit of ${(reverse ? 4 : 6) * unit} m.`), detail);
    });
    assert.equal(report.success, height === 6 && !reverse);
    const region = report.regions[0]!;
    assert.equal(region.required, unit * unit / 2);
    assert.equal(region.unresolved, 0);
    if (!report.success) {
      assert.equal(region.uncovered, region.required);
      assert.equal(region.bare!.gap, height * unit);
    }
  }
  assert.deepEqual(faces, [[0, 4], [0, 4]]);
});

test("the gap reaches a partial bridge across a deep hollow only along the outward normal", (): void => {
  // The walls support a bridge 62.5 mm above a floor it only partly covers.
  const unit = 1 / 1024;
  const walls = [-96, 96].flatMap((x) => [x, -96, -4, x, 96, -4, x, 96, 64, x, -96, 64]);
  const positions = [...walls, 0, 0, 0, 16, 0, 0, 0, 16, 0].map((n) => n * unit);
  const indices = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 8, 9, 10];
  const read = prepareDressingCoverage(
    { ...wearer, positions, indices },
    [{ ...layer, indices, positions: Float64Array.from(positions) }],
    { ...coverage, standoff: { minimum: unit, maximum: 4 * unit } },
    new Set([8]),
  );
  const results = [68, 69, -68].map((h) => {
    const cloth = [...walls, 0, 0, h, 12, 0, h, 0, 12, h].map((n) => n * unit);
    const { regions: [region] } = read(positions, [cloth]);
    assert.equal(region!.success, false);
    assert.equal(region!.unresolved, 0);
    return [region!.uncovered, region!.bare!.gap];
  });
  const area = unit * unit / 2;
  assert.deepEqual(results, [[(256 - 144) * area, 68 * unit], [256 * area, null], [256 * area, null]]);
});

test("coverage follows neutral material bounds and measures area on the posed skin", (): void => {
  const posed: number[] = [0, 0, 0, 2, 0, 0, 0, 1, 0];
  const chart: number[] = [0, 0, 0.5, 2, 0, 0.5, 0, 1, 0.5];
  const contributors: [number, string][] = [];
  const result: IAutoMovieGarmentStretchFit.IReport = measureDressingCoverage(wearer, posed, [layer], [chart], {
    ...coverage, regions: [{ name: "half", by: ["panel"], parts: [{
      bounds: [{ type: "before", from: HIPS, to: ["leftUpperLeg"], share: 0.5 }],
    }] }],
  }, undefined, (triangle: number, name: string): void => { contributors.push([triangle, name]); });
  assert.ok(result.success);
  assert.deepEqual(contributors, [[0, "panel"]]);
  assert.equal(result.regions[0]!.required, 0.75);
});

test("distant faces of a cloth change no region, and a region covered once more is covered alike", () => {
  const triangles: number[] = [];
  const data: number[] = [];
  for (let i = 0; i < 64; ++i) {
    triangles.push(3 * i, 3 * i + 1, 3 * i + 2);
    const x = i === 63 ? 0 : 2 + i;
    data.push(x, 0, 0.25, x + 1, 0, 0.25, x, 1, 0.25);
  }
  const measure = (indices: number[]): IAutoMovieGarmentStretchFit.IReport =>
    measureDressingCoverage(wearer, wearer.positions, [{ ...layer, indices }], [data], {
      ...coverage, regions: [coverage.regions[0]!, { ...coverage.regions[0]!, name: "other" }],
    });
  const result = measure(triangles);
  assert.ok(result.success);
  assert.deepEqual(result.regions, measure(triangles.slice(-3)).regions);
  assert.deepEqual({ ...result.regions[1]!, name: result.regions[0]!.name }, result.regions[0]);
});

/** Columns round an upright tube, 10 degrees apart. The groove takes the two on each side of the first. */
const COLUMNS: number = 36;

/** An upright tube 400 mm tall, outward, whose wall stands at `radius` of the steps from the first column. */
function tube(radius: (steps: number) => number): { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row <= 8; ++row)
    for (let i: number = 0; i < COLUMNS; ++i) {
      const angle: number = 2 * Math.PI * i / COLUMNS;
      const wall: number = radius(Math.min(i, COLUMNS - i));
      positions.push(wall * AutoMovieGeometryMath.cos(angle), 0.05 * row, wall * AutoMovieGeometryMath.sin(angle));
      if (row === 8) continue;
      const [a, b]: [number, number] = [row * COLUMNS + i, row * COLUMNS + (i + 1) % COLUMNS];
      indices.push(a, a + COLUMNS, b, b, a + COLUMNS, b + COLUMNS);
    }
  return { positions, indices };
}

/** Solids as one surface. */
function join(solids: readonly ReturnType<typeof tube>[]): ReturnType<typeof tube> {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const solid of solids) {
    const first: number = positions.length / 3;
    for (const value of solid.positions) positions.push(value);
    for (const vertex of solid.indices) indices.push(first + vertex);
  }
  return { positions, indices };
}

test("the coat of an animal on four legs is bounded by the joints that the animal names", (): void => {
  const [trunk, limb]: [number, number] = [0.15, 0.05];
  /** The trunk, 1 m long, which lies along x at a height of 0.75 m. */
  function lying(radius: number): ReturnType<typeof tube> {
    const { positions, indices } = tube(() => radius);
    return { indices, positions: positions.map((_, i) => i % 3 === 0 ? 2.5 * positions[i + 1]! - 0.5
      : i % 3 === 1 ? 0.75 - positions[i - 1]! : positions[i]!) };
  }
  /** Both legs of one end, from the ground to 0.55 m. */
  function pair(radius: number, x: number): ReturnType<typeof tube> {
    return join([-0.1, 0.1].map((z) => {
      const { positions, indices } = tube(() => radius);
      return { indices, positions: positions.map((value, i) => i % 3 === 0 ? value + x : i % 3 === 1 ? 1.375 * value : value + z) };
    }));
  }
  const { positions, indices } = join([lying(trunk), pair(limb, -0.4), pair(limb, 0.4)]);
  const joints: Record<string, { x: number; y: number; z: number }> = {};
  for (const [end, x] of [["hind", -0.4], ["fore", 0.4]] as const)
    for (const [flank, z] of [["Left", -0.1], ["Right", 0.1]] as const) {
      joints[end + "Shoulder" + flank] = { x, y: 0.55, z };
      joints[end + "Hoof" + flank] = { x, y: 0, z };
    }
  const [hips, shoulders] = [["hindShoulderLeft", "hindShoulderRight"], ["foreShoulderLeft", "foreShoulderRight"]] as const;
  const [hooves, tops] = [Object.keys(joints).filter((name) => name.includes("Hoof")), [...hips, ...shoulders]];
  const coat: IAutoMovieGarmentCoverage = {
    standoff: { minimum: 0.0005, maximum: 0.005 },
    regions: [
      // From the hips to a collar a tenth of the way past the shoulders, above the legs.
      { name: "trunk", by: ["back", "sleeves"], parts: [{ bounds: [
        { type: "beyond", from: hips, to: shoulders, share: 0 },
        { type: "before", from: hips, to: shoulders, share: 1.1 },
        { type: "beyond", from: hooves, to: tops, share: 1 },
      ] }] },
      // The upper half of every leg.
      { name: "legs", by: ["back", "sleeves"], parts: [{ bounds: [
        { type: "beyond", from: hooves, to: tops, share: 0.5 },
        { type: "before", from: hooves, to: tops, share: 1 },
      ] }] },
    ],
  };
  /** The coat 2 mm outside the skin, with sleeves on the legs at these ends. */
  function wear(...ends: readonly number[]): IAutoMovieGarmentStretchFit.IReport {
    const pieces = [lying(trunk + 0.002), join(ends.map((x) => pair(limb + 0.002, x)))];
    return measureDressingCoverage({ positions, indices, joints }, positions,
      pieces.map((piece, i) => ({ ...layer, name: ["back", "sleeves"][i]!, indices: piece.indices })),
      pieces.map((piece) => piece.positions), coat);
  }
  /** The wall of a tube of this radius and length, which has flat sides. */
  function wall(radius: number, length: number): number {
    return 2 * COLUMNS * radius * AutoMovieGeometryMath.sin(Math.PI / COLUMNS) * length;
  }
  const { regions } = wear(-0.4, 0.4);
  for (const [i, area] of [wall(trunk, 0.88), 4 * wall(limb, 0.275)].entries()) {
    const { required, uncovered, unresolved, reason } = regions[i]!;
    assert.equal(reason, null);
    assert.ok(Math.abs(required - area) < 1e-9, `${required} is not ${area}`);
    assert.ok((uncovered + unresolved) / required < 1e-6, `${uncovered} and ${unresolved}`);
  }
  // Without the sleeves of the hind legs only the legs are bare.
  const bare = wear(0.4).regions;
  assert.ok((bare[0]!.uncovered + bare[0]!.unresolved) / bare[0]!.required < 1e-6);
  assert.equal(bare[1]!.success, false);
  assert.ok(bare[1]!.uncovered > 0.1 * bare[1]!.required, `${bare[1]!.uncovered}`);
});

/** The convex outline of the grooved tube: a chord from one edge of the groove to the other. */
function outline(steps: number): number {
  const step: number = 2 * Math.PI / COLUMNS;
  return steps < 2 ? 0.1 * AutoMovieGeometryMath.cos(2 * step) / AutoMovieGeometryMath.cos(steps * step) : 0.1;
}

test.each([0.012, 0.02])("cloth over a groove of %f m may stand off by the depth of the groove and no more", (depth: number): void => {
  const { positions, indices } = tube((steps) => 0.1 - depth * Math.max(0, 1 - steps / 2));
  const grooved: IAutoMovieModelProducts["wearer"] = {
    positions, indices, joints: {
      leftUpperLeg: { x: 0, y: 0.1, z: -0.05 }, rightUpperLeg: { x: 0, y: 0.1, z: 0.05 },
      leftUpperArm: { x: 0, y: 0.3, z: -0.05 }, rightUpperArm: { x: 0, y: 0.3, z: 0.05 },
    },
  };
  const round: IAutoMovieGarmentCoverage.IPart = { bounds: [
    { type: "beyond", from: HIPS, to: ["leftUpperArm", "rightUpperArm"], share: 0 },
    { type: "before", from: HIPS, to: ["leftUpperArm", "rightUpperArm"], share: 1 },
  ] };
  /** The share of the skin that a cloth 1 mm outside the outline leaves bare, lifted further over the groove. */
  function bare(lift: number): number {
    const cloth = tube((steps) => outline(steps) + 0.001 + (steps < 2 ? lift : 0));
    const { required, uncovered, unresolved, reason } = measureDressingCoverage(
      grooved, positions, [{ ...layer, indices: cloth.indices }], [cloth.positions],
      { standoff: { minimum: 0.0005, maximum: 0.005 }, regions: [{ name: "round", by: ["panel"], parts: [round] }] },
    ).regions[0]!;
    assert.equal(reason, null);
    return (uncovered + unresolved) / required;
  }
  // The floor lies deeper under the cloth than the standoff, so only the bridge covers it.
  assert.ok(outline(0) - (0.1 - depth) > 0.005);
  assert.ok(bare(0) < 1e-6, `${bare(0)}`);
  assert.ok(bare(0.01) > 0.01, `${bare(0.01)}`);
});

test("prepared coverage reads the skin of each of three poses, tells an invalid bound first, and matches cold reads", (): void => {
  const twoFaceWearer: IAutoMovieModelProducts["wearer"] = {
    positions: [
      0, 0, 0, 1, 0, 0, 0, 1, 0,
      2, 0, 0, 3, 0, 0, 2, 1, 0,
    ],
    indices: [0, 1, 2, 3, 4, 5],
    joints: wearer.joints,
  };
  const selected: ReadonlySet<number> = new Set([0, 1, 2]);
  const multiPart: IAutoMovieGarmentCoverage = {
    standoff: { minimum: 0.25, maximum: 0.5 },
    regions: [{
      name: "front",
      by: ["panel"],
      parts: [
        { bounds: [{ type: "before", from: HIPS, to: ["leftUpperLeg"], share: 0.5 }] },
        { bounds: [{ type: "beyond", from: HIPS, to: ["leftUpperLeg"], share: 0.5 }] },
      ],
    }],
  };
  const prepared = prepareDressingCoverage(twoFaceWearer, [layer], multiPart, selected);
  const poses: readonly (readonly [skin: number[], draw: Float32Array])[] = [
    [
      [0, 0, 0, 1, 0, 0, 0, 1, 0, 2, 0, 0, 3, 0, 0, 2, 1, 0],
      new Float32Array([0, 0, 0.25, 1, 0, 0.25, 0, 1, 0.25]),
    ],
    [
      [0, 0, 0, 2, 0, 0, 0, 1, 0, 2, 0, 0, 3, 0, 0, 2, 1, 0],
      new Float32Array([0, 0, 0.25, 2, 0, 0.25, 0, 1, 0.75]),
    ],
    [
      [0, 0, 0, 1.5, 0, 0, 0, 1.5, 0, 2, 0, 0, 3, 0, 0, 2, 1, 0],
      new Float32Array([0, 0, 0.4, 1.5, 0, 0.4, 0, 1.5, 0.4]),
    ],
  ];
  let posedChecks: number = 0;
  for (const [posedSkin, draw] of poses) {
    let skinReads: number = 0;
    const trackedSkin: ArrayLike<number> = new Proxy(posedSkin, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++skinReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const warm = prepared(trackedSkin, [draw]);
    if (skinReads > 0) ++posedChecks;
    const cold = measureDressingCoverage(
      twoFaceWearer,
      posedSkin,
      [layer],
      [draw],
      multiPart,
      selected,
    );
    assert.deepEqual(warm, cold);
  }
  assert.equal(posedChecks, 3);

  const invalidLater: IAutoMovieGarmentCoverage = {
    standoff: { minimum: 0.25, maximum: 0.5 },
    regions: [{
      name: "ordered",
      by: ["panel"],
      parts: [
        part,
        { bounds: [{ type: "beyond", from: ["missingJoint"], to: ["leftUpperLeg"], share: 0 }] },
      ],
    }],
  };
  const orderedPrepared = prepareDressingCoverage(wearer, [layer], invalidLater);
  const degenerateSkin: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const validDraw: Float32Array = new Float32Array([0, 0, 0.25, 1, 0, 0.25, 0, 1, 0.25]);
  // Part 1 is invalid on face 0 before posed area is read, matching cold refusal exactly.
  assert.deepEqual(
    orderedPrepared(degenerateSkin, [validDraw]),
    measureDressingCoverage(wearer, degenerateSkin, [layer], [validDraw], invalidLater),
  );
});

test("prepared coverage reads static bounds once, keeping nested poses and failed panels separate", (): void => {
  const neutral: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0];
  const joints = wearer.joints;
  let places: number = 0;
  let coordinates: number = 0;
  let distances: number = 0;
  const surface: IAutoMovieModelProducts["wearer"] = {
    positions: new Proxy(neutral, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++coordinates;
        return Reflect.get(target, key, receiver);
      },
    }),
    indices: [0, 1, 2, 2, 1, 3],
    joints: new Proxy(joints, {
      get(target, key, receiver) {
        ++places;
        return Reflect.get(target, key, receiver);
      },
    }),
  };
  const requirements: IAutoMovieGarmentCoverage = {
    get standoff() {
      ++distances;
      return coverage.standoff;
    },
    regions: ["one", "two"].map((name) => ({ name, by: ["panel"], parts: [part] })),
  };
  const panel: IAutoMovieGarmentStretchFit.ILayer = {
    ...layer, indices: [0, 1, 2, 2, 1, 3], positions: new Float64Array(12),
  };
  const full: Float32Array = Float32Array.from(neutral, (v, i) => i % 3 === 2 ? 0.5 : v);
  const read = prepareDressingCoverage(surface, [panel], requirements);
  assert.deepEqual(read(neutral, []).regions.map((r) => r.reason),
    ["Incompatible draw buffers.", "Incompatible draw buffers."]);
  assert.equal(coordinates, 0);
  const layers: [number, string][] = [];
  const expected = read(neutral, [full], (face, id) => {
    layers.push([face, id]);
    if (layers.length === 1) {
      const inside = read(neutral, [neutral]);
      assert.deepEqual(inside.regions.map((r) => r.uncovered), [1, 1]);
    }
  });
  assert.ok(expected.success);
  assert.deepEqual(layers, [[0, "panel"], [1, "panel"], [0, "panel"], [1, "panel"]]);
  const torn: Float32Array = full.slice();
  torn[11] = Infinity;
  assert.deepEqual(read(neutral, [torn]).regions.map((r) => r.reason),
    ["Nonfinite garment triangle.", "Nonfinite garment triangle."]);
  assert.deepEqual(read(neutral, [full]), expected);
  // Two material triangles shared by two regions. Each region reads four
  // joint references for the first bound and three for the second.
  assert.deepEqual({ coordinates, places, distances }, { coordinates: 18, places: 14, distances: 1 });
});

test.each([0.01, 0.008])("the irrational cut at scale %s keeps the proven gap and identifies its uncertainty", (size) => {
  const skin = [0, 0, 0, size, 0, 0, 0, size, size];
  const tilted = [0, 0, 0, size, -size, size, 0, size, size];
  const fitting = { ...coverage, standoff: { minimum: 0, maximum: size / 2 } };
  const read = prepareDressingCoverage({ ...wearer, positions: skin }, [layer], fitting);
  const details: string[] = [];
  const report = read(skin, [tilted], undefined, (_, __, ___, text) => details.push(text));
  const region = report.regions[0]!;
  assert.ok(!report.success && !region.success && region.unresolved > 0 && region.unresolved < 1e-51);
  const exposed = size * size * Math.SQRT1_2 * (1 - Math.SQRT1_2 / 2) ** 2;
  assert.ok(Math.abs(region.uncovered - exposed) <= 2 * Number.EPSILON * exposed);
  assert.deepEqual(read(skin, [tilted]), report);
  assert.equal(details.length, 1);
  assert.match(details[0]!, /Skin triangle 0.*uncovered/);
  assert.match(details[0]!, /unresolved.*skin triangle 0.*panel triangle 0.*standoff/);
  // A second panel within the closed interval certifies the whole patch.
  const full = prepareDressingCoverage({ ...wearer, positions: skin },
    [{ ...layer, indices: [0, 1, 2, 3, 4, 5], positions: new Float64Array(18) }], fitting);
  const cleared = full(skin, [[...tilted, ...skin]], undefined, () => assert.fail("stale strip"));
  assert.ok(cleared.success);
  assert.equal(cleared.regions[0]!.unresolved, 0);
});

test("a projection keeps the local standoff grid when another panel changes its exponent", (): void => {
  const skin: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 1];
  const tilted: number[] = [0, 0, 0, 1, -1, 1, 0, 1, 1];
  const region: IAutoMovieGarmentCoverage.IRegion = { name: "incline", by: ["panel"], parts: [part] };
  let reads: number = 0;
  const read = prepareDressingCoverage(
    { ...wearer, positions: skin },
    [{ ...layer, indices: [0, 1, 2, 3, 4, 5], positions: new Float64Array(18) }],
    {
      regions: [region],
      get standoff() {
        ++reads;
        return { minimum: 0, maximum: 0.5 };
      },
    },
  );
  function probe(z: number): IAutoMovieGarmentStretchFit.IRegion {
    return read(skin, [[...tilted, 2, 0, z, 3, 0, z, 2, 1, z]]).regions[0]!;
  }
  const reference = probe(1);
  // The height above the skin is sqrt(2) times the second barycentric weight.
  const width: number = 1 - 0.5 / Math.sqrt(2);
  const area: number = Math.sqrt(2) / 2;
  assert.ok(Math.abs(reference.uncovered - area * width * width) <= Number.EPSILON);
  assert.ok(reference.unresolved > 0 && !reference.success);
  for (const z of [Number.MIN_VALUE, -0, Number.MAX_VALUE, 1])
    assert.deepEqual(probe(z), reference);
  // A covered side can leave a nonempty triangle smaller than one binary64 area.
  const height: number = AutoMovieGeometryMath.pow(2, -900);
  const sharp: number[] = [0, 0, 0, -1, height, 0, -1, 0, 0];
  const corner = prepareDressingCoverage({ ...wearer, positions: sharp }, [layer], coverage);
  function uncovered(delta: number): IAutoMovieGarmentStretchFit.IRegion {
    const draw = new Float32Array([-delta, -1, 0.25, -delta, 3, 0.25, -3, -1, 0.25]);
    return corner(sharp, [draw]).regions[0]!;
  }
  assert.ok(uncovered(0).success);
  // The uncovered tip has area height times delta squared, divided by two.
  assert.equal(uncovered(AutoMovieGeometryMath.pow(2, -86)).uncovered, 2 * Number.MIN_VALUE);
  assert.equal(uncovered(AutoMovieGeometryMath.pow(2, -87)).reason, "Unrepresentable uncovered area.");
  assert.equal(reads, 1);
});

test("subdividing a distant triangle cannot change which skin supports a bridge", (): void => {
  const unit = 1 / 1024;
  const walls = [-8, 8].flatMap((x) => [x, -8, -2, x, 8, -2, x, 8, 2, x, -8, 2]);
  const positions = [...walls, 0, 0, 0, 1, 0, 0, 0, 1, 0].map((n) => n * unit);
  const indices = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 8, 9, 10];
  // The large triangle ends at x + y = -32. Its box contains both
  // walls, but the nearest wall corner is still 16 / sqrt(2) away.
  // The small triangle is six units above a floor with no support.
  const cloth = Float64Array.from([
    0, 0, 6, 1, 0, 6, 0, 1, 6,
    -72, -72, 2, 40, -72, 2, -72, 40, 2,
    -16, -72, 2, -16, -16, 2, -72, -16, 2,
  ], (n) => n * unit);
  const results = [[3, 4, 5], [3, 6, 8, 6, 4, 7, 8, 7, 5, 6, 7, 8]].map((remote) => {
    const read = prepareDressingCoverage(
      { ...wearer, positions, indices },
      [{ ...layer, indices: [0, 1, 2, ...remote], positions: cloth }],
      { ...coverage, standoff: { minimum: unit, maximum: 4 * unit } },
      new Set([8]),
    );
    const depths: number[] = [];
    const report = read(positions, [cloth], undefined, (_region, _face, depth) => depths.push(depth));
    return { success: report.success, depths, uncovered: report.regions[0]!.uncovered };
  });
  const bare = { success: false, depths: [0], uncovered: unit * unit / 2 };
  assert.deepEqual(results, [bare, bare]);
});

test("Preserve physical fit decisions before rounding positions for drawing", (): void => {
  const eps26: number = AutoMovieGeometryMath.pow(2, -26);
  const shift24: number = AutoMovieGeometryMath.pow(2, 24);
  assert.equal(Math.fround(1 + eps26), 1);
  assert.equal(Math.fround(0.5 + eps26), 0.5);
  assert.equal(Math.fround(shift24 + 1), shift24);

  const fabric = {
    id: "sheet", density: 1, thickness: 0.002, warp: 1, weft: 1, shear: 1, bending: 1, damping: 0, friction: 0.5,
  };
  const declaration: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer> = {
    id: "panel", garment: { type: "reference", target: "garment", id: "cut" }, color: "#ff0000",
    fabric, at: { x: 0, y: 0, z: 0.25 }, clearance: 0.001, stretch: 0,
  };

  /** Build a flat grid of `count` disjoint unit right triangles in XY, with optional X stretch and Z standoff. */
  function buildFixture(count: number, z: number, extraX: number = 0): {
    readonly wearer: IAutoMovieModelProducts["wearer"];
    readonly placed: IAutoMovieModelProducts.ILayer;
    readonly cut: IAutoMovieGarmentCut;
    readonly coverage: IAutoMovieGarmentCoverage;
  } {
    const skinPositions: number[] = [];
    const clothPositions: number[] = [];
    const indices: number[] = [];
    const flat: { x: number; y: number }[] = [];
    const panels: string[] = [];
    const masses: number[] = [];
    for (let t: number = 0; t < count; ++t) {
      const ox: number = 2 * t;
      const base: number = 3 * t;
      skinPositions.push(ox, 0, 0, ox + 1, 0, 0, ox, 1, 0);
      clothPositions.push(ox, 0, z, ox + 1 + (t === 0 ? extraX : 0), 0, z, ox, 1, z);
      indices.push(base, base + 1, base + 2);
      flat.push({ x: ox, y: 0 }, { x: ox + 1, y: 0 }, { x: ox, y: 1 });
      panels.push("panel", "panel", "panel");
      masses.push(1 / 6, 1 / 6, 1 / 6);
    }
    const cut: IAutoMovieGarmentCut = {
      name: "patch", pattern: { panels: [] }, outlines: [], solution: {}, seams: [], closures: [],
      density: 1, holds: [], sites: [], folds: [], overlays: [],
      placements: { panel: { pivot: { x: 0, y: 0 }, translation: { x: 0, y: 0, z: 0 }, turn: { y: 0, z: 0 } } },
      topology: { flat, panels, particles: [...indices], indices, masses, seams: [], rims: [] },
    };
    const placed: IAutoMovieModelProducts.ILayer = {
      id: declaration.id, origin: { x: 0, y: 0, z }, support: declaration, stance: [], cut,
      surface: {
        domain: declaration.id, step: 0, bounds: null,
        mesh: { positions: clothPositions, indices, normals: null, uvs: null, skin: null },
      },
    };
    const joints = {
      leftUpperLeg: { x: 2 * count, y: 0, z: 0 }, rightUpperLeg: { x: -2 * count, y: 0, z: 0 },
      leftUpperArm: { x: 2 * count, y: 1, z: 0 }, rightUpperArm: { x: -2 * count, y: 1, z: 0 },
    };
    const cov: IAutoMovieGarmentCoverage = {
      standoff: { minimum: 0.25, maximum: 0.5 },
      regions: [{
        name: "front",
        by: [declaration.id],
        parts: [{
          bounds: [
            { type: "beyond", from: ["leftUpperLeg", "rightUpperLeg"], to: ["leftUpperArm", "rightUpperArm"], share: 0 },
            { type: "before", from: ["leftUpperLeg", "rightUpperLeg"], to: ["leftUpperLeg"], share: 1 },
          ],
        }],
      }],
    };
    return { wearer: { positions: skinPositions, indices, joints }, placed, cut, coverage: cov };
  }

  const readCounts: number[] = [];
  for (const count of [8, 16]) {
    // 1. Sub-binary32 physical overstretch (1 + 2^-26 at stretch = 0): binary32 rounds to 1
    //    and hides the stretch, while physical fit decisions MUST reject it.
    const stretched = buildFixture(count, 0.25, eps26);
    const drawnStretched = Float32Array.from(stretched.placed.surface.mesh.positions);
    assert.equal(garmentStretchAdmitted(stretched.cut.topology!, drawnStretched, 0), true);
    const fitStretched = bindDressingFit(
      stretched.wearer, [declaration], [stretched.placed], stretched.coverage,
    );
    assert.ok(fitStretched.success);
    const stretchBuf = new Float32Array(stretched.placed.surface.mesh.positions.length);
    const stretchReport = fitStretched.value.update(stretched.wearer.positions, [stretchBuf]);
    assert.equal(stretchReport.success, false, `size ${count}: 1 + 2^-26 stretch must fail before float32 rounding`);
    assert.match((stretchReport.findings ?? []).join(" "), /overstretched|collapsed/u);

    // 2. Sub-binary32 physical standoff excess (0.5 + 2^-26 > maximum 0.5): binary32 rounds
    //    down to 0.5 and hides the gap, while physical coverage MUST reject it.
    const standoffExcess = buildFixture(count, 0.5 + eps26, 0);
    const physicalCov = measureDressingCoverage(
      standoffExcess.wearer,
      standoffExcess.wearer.positions,
      [{ ...layer, indices: standoffExcess.cut.topology!.indices, positions: Float64Array.from(standoffExcess.placed.surface.mesh.positions) }],
      [standoffExcess.placed.surface.mesh.positions],
      standoffExcess.coverage,
    );
    const drawnCov = measureDressingCoverage(
      standoffExcess.wearer,
      standoffExcess.wearer.positions,
      [{ ...layer, indices: standoffExcess.cut.topology!.indices, positions: Float64Array.from(standoffExcess.placed.surface.mesh.positions) }],
      [Float32Array.from(standoffExcess.placed.surface.mesh.positions)],
      standoffExcess.coverage,
    );
    assert.equal(physicalCov.success, false);
    assert.equal(physicalCov.regions[0]!.uncovered, 0.5 * count);
    assert.equal(drawnCov.success, true);
    const fitStandoff = bindDressingFit(
      standoffExcess.wearer, [declaration], [standoffExcess.placed], standoffExcess.coverage,
    );
    assert.ok(fitStandoff.success);
    const standoffBuf = new Float32Array(standoffExcess.placed.surface.mesh.positions.length);
    const standoffReport = fitStandoff.value.update(standoffExcess.wearer.positions, [standoffBuf]);
    assert.equal(standoffReport.success, false, `size ${count}: 0.5 + 2^-26 standoff must fail before float32 rounding`);
    assert.equal(standoffReport.regions[0]!.uncovered, 0.5 * count);

    // 3. Translation to 2^24: physical Float64 coverage/geometry stays exact while the
    //    independent drawn-buffer gate rejects the collapsed Float32 triangle. Moderate +2
    //    translation succeeds on both physical and drawn gates, and row permutation matches.
    const valid = buildFixture(count, 0.375, 0);
    for (const fixture of [valid, standoffExcess, valid]) {
      const input: AutoMoviePhysicsDressing.coverDressing.IInput = {
        neutral: fixture.wearer, declared: [declaration], placed: [fixture.placed],
        coverage: fixture.coverage, vertices: undefined,
      };
      const result = AutoMoviePhysicsDressing.coverDressing(input);
      assert.equal(result.success, fixture === valid);
      assert.ok(result.value.report);
      assert.equal(result.value.report.success, fixture === valid);
      assert.equal(result.value.report.regions[0]!.uncovered, fixture === valid ? 0 : count / 2);
    }
    const fitValid = AutoMoviePhysicsDressing.bindDressingFit(valid.wearer, [declaration], [valid.placed], valid.coverage);
    assert.ok(fitValid.success);
    const validBuf = new Float32Array(valid.placed.surface.mesh.positions.length);
    let skinReads: number = 0;
    const trackedSkin = new Proxy(valid.wearer.positions, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++skinReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const restReport = fitValid.value.update(trackedSkin, [validBuf]);
    assert.ok(restReport.success, JSON.stringify(restReport));
    readCounts.push(skinReads);

    const moved2 = Array.from(valid.wearer.positions, (v, i) => i % 3 < 2 ? v + 2 : v);
    const moved2Report = fitValid.value.update(moved2, [validBuf]);
    assert.ok(moved2Report.success, JSON.stringify(moved2Report));

    const moved24 = Array.from(valid.wearer.positions, (v, i) => i % 3 < 2 ? v + shift24 : v);
    const physicalMoved24 = Array.from(valid.placed.surface.mesh.positions, (v, i) => i % 3 < 2 ? v + shift24 : v);
    const physicalAt24 = measureDressingCoverage(
      valid.wearer,
      moved24,
      [{ ...layer, indices: valid.cut.topology!.indices, positions: Float64Array.from(valid.placed.surface.mesh.positions) }],
      [physicalMoved24],
      valid.coverage,
    );
    assert.ok(physicalAt24.success, JSON.stringify(physicalAt24));
    const reportAt24 = fitValid.value.update(moved24, [validBuf]);
    assert.equal(reportAt24.success, false, `size ${count}: drawn buffer collapse at 2^24 must be rejected`);
    assert.match((reportAt24.findings ?? []).join(" "), /collapsed/u);
    // Undo back to rest restores exact original report and draw buffer.
    assert.deepEqual(fitValid.value.update(valid.wearer.positions, [validBuf]), restReport);

    // Row-permutation invariance on coverage (reversing triangle order leaves required/uncovered/unresolved identical).
    const revIndices: number[] = [];
    for (let t: number = count - 1; t >= 0; --t) revIndices.push(3 * t, 3 * t + 1, 3 * t + 2);
    const permReport = measureDressingCoverage(
      { ...valid.wearer, indices: revIndices },
      valid.wearer.positions,
      [{ ...layer, indices: revIndices, positions: Float64Array.from(valid.placed.surface.mesh.positions) }],
      [valid.placed.surface.mesh.positions],
      valid.coverage,
    );
    assert.deepEqual(permReport, restReport);

    // 4. Held sewn garment with solver spy: zero work at startup, physical Float64 signed gap
    //    preserved across settle -> contact demand with ZERO replay of settlement, plus edit/undo.
    const heldBase = buildFixture(count, 0.25, 0);
    const heldCut: IAutoMovieGarmentCut = { ...heldBase.cut, holds: [{ opening: "rim" }] };
    const heldPlaced: IAutoMovieModelProducts.ILayer = { ...heldBase.placed, cut: heldCut };
    let settles: number = 0;
    let clearancePrepares: number = 0;
    let gapPrepares: number = 0;
    let bendExtraX: number = 0;
    const settledHeight: number = 0.25 + eps26;
    const spySolver: IAutoMovieGarmentSolver = {
      ...AutoMoviePhysicsGarment,
      prepareCarrying(surface) {
        const prepared = AutoMoviePhysicsGarment.prepareCarrying(surface);
        if (!prepared.success) return prepared;
        return {
          success: true,
          value: {
            bind(cloth) {
              return {
                success: true,
                value(_skin) {
                  ++settles;
                  const out = Float64Array.from(cloth.positions);
                  for (let i: number = 2; i < out.length; i += 3) out[i] = settledHeight;
                  out[3] = out[3]! + bendExtraX;
                  return out;
                },
              };
            },
          },
        };
      },
      prepareClearance(props) {
        ++clearancePrepares;
        return AutoMoviePhysicsGarment.prepareClearance(props);
      },
      prepareGap(props) {
        ++gapPrepares;
        return AutoMoviePhysicsGarment.prepareGap(props);
      },
    };
    const fitSewn = bindDressingFit(
      heldBase.wearer, [declaration], [heldPlaced], heldBase.coverage, [0, 1, 2], undefined, spySolver,
    );
    assert.ok(fitSewn.success);
    // Startup does zero solver work.
    assert.deepEqual({ settles, clearancePrepares, gapPrepares }, { settles: 0, clearancePrepares: 0, gapPrepares: 0 });
    const sewnBuf = new Float32Array(heldBase.placed.surface.mesh.positions.length);
    // Rest lookup without contacts does zero settle and zero gap work.
    const restSewn = fitSewn.value.update(heldBase.wearer.positions, [sewnBuf], false);
    assert.ok(restSewn.success, JSON.stringify(restSewn));
    assert.equal(settles, 0);
    assert.equal(gapPrepares, 0);
    assert.equal("contacts" in restSewn, false);

    // Bent pose without contacts settles once; requesting contacts on the same pose replays ZERO settlements
    // and reports exact Float64 signed gap (including the sub-float32 2^-26 height!).
    const bent = Array.from(heldBase.wearer.positions);
    bent[3 * 3 + 2] = -1 / 128;
    const bentPlain = fitSewn.value.update(bent, [sewnBuf], false);
    assert.ok(bentPlain.success, JSON.stringify(bentPlain));
    assert.equal(settles, 1);
    assert.equal(gapPrepares, 0);
    const clearancesAfterBend: number = clearancePrepares;
    const bentContacts = fitSewn.value.update([...bent], [sewnBuf], true);
    assert.ok(bentContacts.success, JSON.stringify(bentContacts));
    assert.equal(settles, 1, "requesting contacts on cached pose must not replay settlement");
    assert.equal(clearancePrepares, clearancesAfterBend);
    assert.equal(gapPrepares, 1);
    // Expected physical signed gap to triangle 0 (at z = 0) with thickness 0.002 -> settledHeight - 0.001.
    const expectedGap: number = settledHeight - fabric.thickness / 2;
    assert.equal(bentContacts.contacts!.length, 1);
    assert.ok(
      Math.abs(bentContacts.contacts![0]!.gap - expectedGap) <= 4 * Number.EPSILON,
      `expected physical gap ${expectedGap}, got ${bentContacts.contacts![0]!.gap}`,
    );

    // Edit: introduce sub-float32 physical stretch (1 + 2^-26) in a new bend -> rejected.
    bendExtraX = eps26;
    const bentEdited = Array.from(heldBase.wearer.positions);
    bentEdited[3 * 3 + 2] = -1 / 64;
    const editedReport = fitSewn.value.update(bentEdited, [sewnBuf], false);
    assert.equal(editedReport.success, false, "settled 1 + 2^-26 physical stretch must be rejected");
    // Undo back to previous bent pose -> exact original report with zero new settlement.
    bendExtraX = 0;
    assert.deepEqual(fitSewn.value.update(bent, [sewnBuf], true), bentContacts);
    assert.equal(settles, 2);
  }

  // Work scales linearly from N=8 to 2N=16 without quadratic blowup.
  assert.ok(readCounts[1]! <= 2.5 * readCounts[0]!, JSON.stringify(readCounts));

  // Uncommon helper control: full (deviation = 0) vs reduced (AutoMovieGeometryGarment.WEARER_DEVIATION) bearing surface
  // on a curved patch preserves clearance without penetrating full skin.
  const side: number = 8;
  const bowlPositions: number[] = [];
  const bowlIndices: number[] = [];
  for (let i: number = 0; i <= side; ++i)
    for (let k: number = 0; k <= side; ++k) {
      const u: number = i / side - 0.5;
      const v: number = k / side - 0.5;
      bowlPositions.push(i / side, k / side, 0.004 * (u * u + v * v));
      if (i === side || k === side) continue;
      const a: number = i * (side + 1) + k;
      bowlIndices.push(a, a + side + 1, a + 1, a + 1, a + side + 1, a + side + 2);
    }
  const smallCut: IAutoMovieGarmentCut = {
    name: "patch", pattern: { panels: [] }, outlines: [], solution: {}, seams: [], closures: [],
    density: 1, holds: [], sites: [],
    folds: [{ id: "fold", panel: "panel", points: [{ x: 0.25, y: 0.25 }, { x: 0.5, y: 0.5 }], degrees: 180 }],
    overlays: [],
    placements: { panel: { pivot: { x: 0, y: 0 }, translation: { x: 0, y: 0, z: 0 }, turn: { y: 0, z: 0 } } },
    topology: {
      flat: [{ x: 0.25, y: 0.25 }, { x: 0.5, y: 0.25 }, { x: 0.25, y: 0.5 }],
      panels: ["panel", "panel", "panel"], particles: [0, 1, 2], indices: [0, 1, 2],
      masses: [1 / 64, 1 / 64, 1 / 64], seams: [], rims: [],
    },
  };
  const supports: { readonly clearance: number; readonly deviation: number | undefined; readonly vertices: number }[] = [];
  const devSolver: IAutoMovieGarmentSolver = {
    ...AutoMoviePhysicsGarment,
    wear(_cut, support) {
      supports.push({
        clearance: support.clearance,
        deviation: support.deviation,
        vertices: support.wearer.positions.length / 3,
      });
      return { success: true, value: { positions: Float64Array.of(0.25, 0.25, 0.02, 0.5, 0.25, 0.02, 0.25, 0.5, 0.02), extension: 0 } };
    },
  };
  const bowlWearer: IAutoMovieModelProducts["wearer"] = { positions: bowlPositions, indices: bowlIndices, joints: {} };
  assert.ok(AutoMoviePhysicsDressing.placeDressingLayers(bowlWearer, [declaration], [smallCut], {}, undefined, devSolver, [], 0).success);
  assert.ok(placeDressingLayers(bowlWearer, [declaration], [smallCut], {}, undefined, devSolver, [], AutoMovieGeometryGarment.WEARER_DEVIATION).success);
  assert.equal(supports[0]!.deviation, undefined);
  assert.equal(supports[0]!.clearance, declaration.clearance);
  assert.equal(supports[1]!.deviation, AutoMovieGeometryGarment.WEARER_DEVIATION);
  assert.equal(supports[1]!.clearance, declaration.clearance + AutoMovieGeometryGarment.WEARER_DEVIATION);
  assert.ok(supports[1]!.vertices <= supports[0]!.vertices);
});

test("a refused second neutral face leaves no partial template on retry", () => {
  const body = { ...wearer, indices: [0, 1, 2, 0, 1, 2] };
  const panel = { ...layer, positions: Float64Array.from(wearer.positions) };
  const draw = Float32Array.of(0, 0, 0.25, 1, 0, 0.25, 0, 1, 0.25);
  const prepare = () => AutoMoviePhysicsDressing.prepareDressingCoverage(body, [panel], coverage);
  const read = prepare();
  let visits = 0;
  const refusal = new Error("second neutral face refused");
  const work: IAutoMovieWorkObserver = {
    debit(resource) {
      if (resource === "traversed" && ++visits === 2) throw refusal;
    },
    reserve: () => () => {},
  };
  const hits: number[] = [];
  const attempt = () => read(body.positions, [draw], (i) => hits.push(i), undefined, work);
  assert.throws(attempt, (error) => error === refusal);
  assert.deepEqual(hits, []);
  const fresh = prepare()(body.positions, [draw]);
  assert.equal(fresh.regions[0]!.required, 1);
  assert.ok(fresh.success);
  for (let i = 0; i < 2; ++i) {
    assert.deepEqual(attempt(), fresh);
    assert.deepEqual(hits.splice(0), [0, 1]);
  }
});

test("observed coverage retries a refused preparation and reuses only the neutral work", (): void => {
  const panels = [{ ...layer, positions: Float64Array.from(wearer.positions) }];
  const draw = new Float32Array([0, 0, 0.25, 1, 0, 0.25, 0, 1, 0.25]);
  const expected = prepareDressingCoverage(wearer, panels, coverage)(wearer.positions, [draw]);
  assert.ok(expected.success);
  const read = prepareDressingCoverage(wearer, panels, coverage);
  let operations = 0, traversed = 0;
  let refuse = true;
  const work: IAutoMovieWorkObserver = {
    debit(resource, count = 1) {
      if (resource === "operations") operations += count;
      if (resource === "traversed") {
        if (refuse) throw new Error("neutral read refused");
        traversed += count;
      }
    },
    reserve: () => () => {},
  };
  const observed = () => read(wearer.positions, [draw], undefined, undefined, work);
  assert.throws(observed, /neutral read refused/u);
  refuse = false;
  operations = 0;
  assert.deepEqual(observed(), expected);
  const cold = operations, bytes = traversed;
  operations = 0;
  traversed = 0;
  assert.deepEqual(observed(), expected);
  assert.ok(operations > 0 && operations < cold);
  assert.ok(traversed > 0 && traversed < bytes);
  const warm = operations;
  assert.deepEqual(read(wearer.positions, [draw]), expected);
  assert.equal(operations, warm);
});

test("bindDressingFit prunes separated wearer body from sewn self-clearance and restores it when rounding brings the draw within margin", (): void => {
  const eps29: number = AutoMovieGeometryMath.pow(2, -29);
  const margin: number = 0.0625;
  const fabric = {
    id: "sheet", density: 1, thickness: 0.002, warp: 1, weft: 1, shear: 1, bending: 1, damping: 0, friction: 0.5,
  };
  const declaration: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer> = {
    id: "panel", garment: { type: "reference", target: "garment", id: "cut" }, color: "#ff0000",
    fabric, at: { x: 0, y: 0, z: 0.25 }, clearance: margin, stretch: 0,
  };
  const cut: IAutoMovieGarmentCut = {
    name: "patch", pattern: { panels: [] }, outlines: [], solution: {}, seams: [], closures: [],
    density: 1, holds: [{ opening: "rim" }], sites: [], folds: [], overlays: [],
    placements: { panel: { pivot: { x: 0, y: 0 }, translation: { x: 0, y: 0, z: 0 }, turn: { y: 0, z: 0 } } },
    topology: {
      flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
      panels: ["panel", "panel", "panel"], particles: [0, 1, 2], indices: [0, 1, 2],
      masses: [1 / 6, 1 / 6, 1 / 6], seams: [], rims: [],
    },
  };
  const seenWearerIndices: number[] = [];
  const spySolver: IAutoMovieGarmentSolver = {
    ...AutoMoviePhysicsGarment,
    prepareClearance(props) {
      seenWearerIndices.push(props.support.wearer.indices.length);
      return AutoMoviePhysicsGarment.prepareClearance(props);
    },
  };
  // 1. Separated sewn layer at z = 0.25 (> margin = 0.0625): wearer body is pruned (0 indices).
  const farPlaced: IAutoMovieModelProducts.ILayer = {
    id: declaration.id, origin: { x: 0, y: 0, z: 0.25 }, support: declaration, stance: [], cut,
    surface: {
      domain: declaration.id, step: 0, bounds: null,
      mesh: { positions: [0, 0, 0.25, 1, 0, 0.25, 0, 1, 0.25], indices: [0, 1, 2], normals: null, uvs: null, skin: null },
    },
  };
  const farFit = bindDressingFit(wearer, [declaration], [farPlaced], undefined, undefined, undefined, spySolver);
  assert.ok(farFit.success);
  const draw = new Float32Array(9);
  assert.ok(farFit.value.update(wearer.positions, [draw]).success);
  assert.deepEqual(seenWearerIndices, [0]);

  // 2. Physical layer at z = 0.0625 + 2^-29 is separated from body at z = 0,
  //    but Float32 rounds z down to 0.0625 (<= margin), so the drawn pass MUST
  //    prepare clearance WITH the wearer body instead of reusing the wearer-less check.
  seenWearerIndices.length = 0;
  const nearZ: number = margin + eps29;
  assert.equal(Math.fround(nearZ), margin);
  const edgePlaced: IAutoMovieModelProducts.ILayer = {
    ...farPlaced,
    origin: { x: 0, y: 0, z: nearZ },
    surface: {
      domain: declaration.id, step: 0, bounds: null,
      mesh: { positions: [0, 0, nearZ, 1, 0, nearZ, 0, 1, nearZ], indices: [0, 1, 2], normals: null, uvs: null, skin: null },
    },
  };
  const edgeFit = bindDressingFit(wearer, [declaration], [edgePlaced], undefined, undefined, undefined, spySolver);
  assert.ok(edgeFit.success);
  edgeFit.value.update(wearer.positions, [draw]);
  assert.deepEqual(seenWearerIndices, [0, 3]);
});

test("coverage reuses one empty hierarchy across repeated reads of an empty panel", (): void => {
  const emptyLayer: IAutoMovieGarmentStretchFit.ILayer = {
    ...layer, indices: [], positions: new Float64Array(0),
  };
  const read = prepareDressingCoverage(wearer, [emptyLayer], coverage);
  const first = read(wearer.positions, [new Float32Array(0)]);
  const second = read(wearer.positions, [new Float32Array(0)]);
  assert.equal(first.success, false);
  assert.equal(first.regions[0]!.uncovered, 0.5);
  assert.deepEqual(second, first);
});
