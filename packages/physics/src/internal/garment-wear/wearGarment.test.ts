import {
  AutoMovieGeometryGarmentPlacement,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieGarmentCut, IAutoMovieGarmentSolver, IAutoMovieGarmentSupport, IAutoMovieGarmentTopology, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsGarment } from "../../garment/AutoMoviePhysicsGarment";
import { block, fabric, flat, left, patch, point, support } from "../test/garmentPatch";
import { countGarmentInside } from "./countGarmentInside";
import { fitGarment } from "./fitGarment";
import { prepareGarmentDistance } from "./prepareGarmentDistance";
import { wearGarment } from "./wearGarment";

/** Axes of all that is told of a garment. */
function told(cut: IAutoMovieGarmentCut, given: Partial<IAutoMovieGarmentSupport>): string[] {
  const result = fitGarment(cut, { ...support, ...given }, left);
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
  assert.ok(worn.success, worn.success ? "" : JSON.stringify(worn));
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
  for (const [name, surface] of [["first", open], ["reversed diagonal", other], ["invalid", doubled],
    ["again", open], ["closed", block]] as const) {
    const result = read(surface);
    assert.ok(result.value);
    assert.equal(result.value.positions.length, 15);
    if (name === "invalid") {
      assert.ok(!result.success);
      assert.ok(result.errors.some((error) => error.axis.startsWith("wearer")));
    } else {
      assert.ok(result.success, result.success ? "" : JSON.stringify(result));
      if (name === "closed") assert.deepEqual(result, solid);
      for (let i: number = 1; i < 15; i += 3) {
        const y: number = result.value.positions[i]!;
        assert.ok(y >= support.clearance && y <= support.clearance + fabric.thickness, String(y));
      }
    }
  }
});

test("a patch comes to rest on what lies below it, at the distance that it keeps", (): void => {
  const result = fitGarment(patch, support, left);
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  const { value } = result;
  assert.ok(value);
  // The clearance, to within the share of the thickness to which its places are asked.
  for (let i: number = 0; i < 5; ++i) {
    const y: number = value.positions[3 * i + 1]!;
    assert.ok(y >= 0.002 && y <= 0.002 + fabric.thickness, `${i}: ${y}`);
  }
});

test("a button and an overlay pull separate faces into contact without welding their centres", (): void => {
  const panel = patch.pattern.panels[0]!;
  const placed = patch.placements.patch!;
  const cloth = patch.topology!;
  const given: IAutoMovieGarmentSolver.IWearSupport = {
    ...support, wearer: { positions: [], indices: [], joints: {} }, gravity: { x: 0, y: 0, z: 0 },
  };
  for (const plies of [1, 3])
    for (const fastening of ["open", "button", "overlay"]) {
      const button = fastening !== "overlay";
      const cut: IAutoMovieGarmentCut = {
        ...patch,
        pattern: { panels: [panel, { ...panel, id: "lap" }] },
        placements: {
          patch: placed,
          lap: { ...placed, translation: { ...placed.translation, y: placed.translation.y + 0.01 } },
        },
        closures: button ? [{ id: "button", left: { panel: "patch", point }, right: { panel: "lap", point } }] : [],
        topology: {
          ...cloth, flat: [...flat, ...flat], panels: [...cloth.panels, ...flat.map(() => "lap")],
          particles: [...cloth.particles, ...cloth.particles.map((row) => row + 5)],
          indices: [...cloth.indices, ...cloth.indices.map((row) => row + 5)],
          masses: [...cloth.masses, ...cloth.masses.map((mass) => plies * mass)],
          plies: [...flat.map(() => 1), ...flat.map(() => plies)],
          ...(button
            ? { closures: [{ id: "button", left: 4, right: 9 }] }
            : { overlays: [{ id: "lap", above: [9], below: [4], side: "outer" as const }] }),
        },
      };
      const fit = AutoMoviePhysicsGarment.wear(cut, {
        ...given, fastened: fastening === "button" ? ["button"] : [],
      }, left, []);
      assert.ok(fit.success, JSON.stringify(fit));
      assert.deepEqual(fit.warnings ?? [], []);
      const { positions } = fit.value;
      const gap: number = positions[3 * 9 + 1]! - positions[3 * 4 + 1]!;
      const thickness: number = (1 + plies) * fabric.thickness / 2;
      const details = JSON.stringify({ fastening, plies, gap, thickness });
      if (fastening === "open") assert.ok(Math.abs(gap - 0.01) <= 1e-12, details);
      else assert.ok(gap >= thickness && gap <= thickness + fabric.thickness / 2, details);

      if (fastening !== "button") continue;
      // The upper panel must slide as it lands. An initial slant makes
      // following only the tangent plane pull the button out of its cloth.
      for (const x of [0.01, 0.02]) {
        const lap = cut.placements.lap!;
        const tilted = AutoMoviePhysicsGarment.wear({
          ...cut,
          placements: { ...cut.placements, lap: { ...lap, translation: { ...lap.translation, x } } },
        }, { ...support, fastened: ["button"] }, left, []);
        assert.ok(tilted.success, tilted.success ? "" : JSON.stringify(tilted.errors));
        assert.deepEqual(tilted.warnings ?? [], []);
        const moved = tilted.value.positions;
        const distance = AutoMovieGeometryMath.hypot(
          moved[27]! - moved[12]!, moved[28]! - moved[13]!, moved[29]! - moved[14]!,
        );
        assert.ok(Math.abs(distance - thickness - fabric.thickness / 4) < 1e-12);
        assert.ok(moved[28]! - moved[13]! >= thickness);
        assert.ok(tilted.value.extension <= support.stretch);
      }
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
  const result = fitGarment(cut, support, left);
  assert.ok(result.success, result.success ? "" : JSON.stringify(result));
  assert.deepEqual(fitGarment(cut, given, left), result);
  assert.equal(reads, 2);
  for (let i: number = 1; i < result.value.positions.length; i += 3)
    assert.ok(Math.abs(result.value.positions[i]! - support.clearance) <= fabric.thickness);

  // A single frame cannot cover the required rest interval. The weight stage
  // still finishes, so only the open panels can account for this finding. The
  // sewn copies are one point, so no thickness between them opposes the stitch
  // and every place on the way is known within the tolerance.
  const brief = fitGarment(cut, { ...support, moves: { stitches: 1 / 60 } }, left);
  assert.ok(brief.success, brief.success ? "" : JSON.stringify(brief));
  assert.deepEqual(fitGarment(cut, { ...given, moves: { stitches: 1 / 60 } }, left), brief);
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
  const held: number[] = [];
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
    const prepared = wearGarment(cut, given, left, []);
    assert.ok(prepared.success);
    const { draw, hang, finish } = prepared.value;
    const drawing = draw();
    assert.ok(drawing);
    // Measure the open copies before welding loses their separation. Every
    // pair of centres shares a point, as do the two tips of each radial seam.
    const separation = (a: number, b: number): number => {
      const x = drawing.value[3 * a]! - drawing.value[3 * b]!;
      const y = drawing.value[3 * a + 1]! - drawing.value[3 * b + 1]!;
      const z = drawing.value[3 * a + 2]! - drawing.value[3 * b + 2]!;
      return Math.sqrt(x * x + y * y + z * z);
    };
    let widest = 0;
    for (let i = 1; i < count; ++i) {
      widest = Math.max(widest, separation(3 * i - 1, 3 * i + 1));
      for (let j = 0; j < i; ++j) widest = Math.max(widest, separation(3 * j, 3 * i));
    }
    const initial = (count - 1) * 0.012;
    assert.ok(widest < initial);
    // Capture the solver's findings before handing them to the next stage.
    // Undecided errors become warnings ahead of that stage's own warnings.
    const warningsOf = (stage: IAutoMovieStagingResult<Float64Array, Float64Array>) => [
      ...(stage.success ? [] : stage.errors.filter(({ kind }) => kind === "undecided")),
      ...(stage.warnings ?? []),
    ].map(({ value, reason, fix }) => [value, reason, fix]);
    const warnings = warningsOf(drawing);
    const settled = hang(drawing);
    warnings.push(...warningsOf(settled));
    const worn = finish(settled);
    assert.deepEqual((worn.warnings ?? []).map(({ value, reason, fix }) => [value, reason, fix]), warnings);
    // A millimetre of cloth and a quarter millimetre of clearance at each end.
    assert.equal(worn.success, widest <= 0.0015, String(widest));
    assert.ok(worn.value);
    assert.deepEqual(worn.value.positions, settled.value);
    const { positions, extension } = worn.value;
    assert.equal(grainReads, count);
    assert.deepEqual(topology.flat, chart);
    assert.equal(positions.length, 3 * (count + 2));
    if (count === 4) held.push(positions[1]!);
    // The right angle of each flat triangle is at its odd rim corner.
    // The two legs there are perpendicular and each has squared length 0.005 m².
    let greatest = 0;
    for (let i = 0; i < count; ++i) {
      const corner = 3 * (i + 2 - i % 2);
      const far = 3 * (i + 1 + i % 2);
      let a = 0;
      let b = 0;
      let cross = 0;
      for (let k = 0; k < 3; ++k) {
        const first = positions[k]! - positions[corner + k]!;
        const second = positions[far + k]! - positions[corner + k]!;
        a += first * first;
        b += second * second;
        cross += first * second;
      }
      assert.ok(a * b > cross * cross);
      const difference = a - b;
      const major = (a + b + Math.sqrt(difference * difference + 4 * cross * cross)) / 2;
      greatest = Math.max(greatest, Math.sqrt(major / 0.005) - 1);
    }
    assert.ok(Math.abs(extension - greatest) < 1e-12, String(extension));
    assert.ok(extension <= given.stretch);
    for (const warning of worn.warnings ?? []) {
      assert.equal(warning.severity, "warning");
      assert.equal(warning.axis, "at");
    }
    if (!worn.success) {
      assert.equal(worn.errors.length, 1);
      const error = worn.errors[0]!;
      assert.equal(error.axis, "at");
      const { reason } = error;
      const remaining = Number(/is kept (\S+) m apart/u.exec(reason)?.[1]);
      assert.ok(remaining > 0.0015 && remaining < initial, reason);
      assert.ok(Math.abs(remaining - widest) < 1e-12, reason);
      assert.match(reason, /^the seam at "[0-3]" at /u);
      assert.ok(Math.abs(Number(/began with a gap of (\S+)/u.exec(reason)?.[1]) - initial) < 1e-12);
      assert.ok(Number(/maximum extension was (\S+)/u.exec(reason)?.[1]) < 1e-12);
      assert.ok(reason.includes(`${count === 2 ? 4 : 5} height constraints`));
      assert.match(reason, /from \d+ to 0 in the open cloth and from \d+ to 0 in the joined cloth/u);
      const strain = /stretches by ([^,]+),/u.exec(reason);
      assert.ok(strain);
      assert.ok(reason.includes(`${strain[1]} after drawing`));
      assert.match(reason, /before drawing the seams, \S+ after drawing, \S+ immediately after joining/u);
      assert.ok(reason.includes(`after clearing the joined cloth and ${extension} after settling`));
      assert.equal(error.expected, reason);
    }
  }
  // Moving just the level of the retained hold lifts the shared centre.
  assert.ok(held[1]! > held[0]!, String(held));
});

test("a garment that finds nothing to hang on is given with a warning that tells how fast it moves", (): void => {
  // The block stands aside. Below the garment it would come to rest on it, however far it falls.
  const away = { ...block, positions: block.positions.map((value, k) => (k % 3 === 0 ? value + 10 : value)) };
  const result = fitGarment(patch, { ...support, wearer: away }, left);
  assert.ok(result.success, result.success ? "" : JSON.stringify(result));
  assert.equal(result.value.positions.length, 15);
  assert.ok(
    result.warnings?.some(({ severity, reason }) => severity === "warning" && /metres per second/u.test(reason)),
    JSON.stringify(result.warnings ?? "no warning"),
  );
});

test("a time to hang that is stated bounds the way of the cloth, and one of nothing is told", (): void => {
  const away = { ...block, positions: block.positions.map((value, k) => (k % 3 === 1 ? value - 10 : value)) };
  // In a twentieth of a second it falls by about 12 mm, less than its size, so it is given as it stands then.
  const { value } = fitGarment(patch, { ...support, wearer: away, moves: { weight: 0.05 } }, left);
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
  assert.ok(fitGarment(closed, support, left).value);
});

test("a cloth of another weight, a clearance inside of it and a negative stretch are told beside a worn garment", (): void => {
  const given = { ...support, fabric: { ...fabric, density: 3 }, clearance: 0, stretch: -1 };
  const result = fitGarment(patch, given, left);
  assert.ok(!result.success);
  const axes: readonly string[] = result.errors.map(({ axis }) => axis);
  for (const axis of ["fabric.density", "clearance", "stretch"]) assert.ok(axes.includes(axis), axis);
  assert.equal(result.value?.positions.length, 15);
});

test("a garment that is only cut is not worn", (): void => {
  const result = fitGarment({ ...patch, density: null, topology: null }, support, left);
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.deepEqual(result.errors.map(({ axis }) => axis), ["density"]);
});

test("a piece turns about the garment's Y, X and Z axes in that order", () => {
  /** Where one metre below and one metre beside the pivot go, as metres to the left, up and to the front. */
  const turned = (turn: IAutoMovieGarmentCut.IPlacement["turn"]): number[] => {
    // The wearer's left is +X, so the front is +Z.
    const placed = AutoMovieGeometryGarmentPlacement.placeGarment({ flat: [{ x: 1, y: 1 }, { x: 2, y: 2 }], panels: ["sleeve", "sleeve"] },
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

test("tests a sewn point once and reports each of its inside copies on its own piece", (): void => {
  const skin = prepareGarmentDistance(block, false);
  const positions = Float64Array.of(0, -0.1, 0, 0, 0.1, 0, 0, -0.3, 0);
  const topology = { ...patch.topology!, panels: ["one", "two", "one", "two", "one"] };
  const copies = [[0, 1, 2], [3], [4]];
  for (const rows of [copies, copies.map((row) => row.slice().reverse())]) {
    let calls: number = 0;
    const counts = countGarmentInside((point) => {
      ++calls;
      return skin(point);
    }, { copies: rows, topology }, positions);
    assert.equal(calls, 3);
    assert.equal(counts.get("one"), 3);
    assert.equal(counts.get("two"), 1);
  }
});

test("a piece that starts deep inside the body is told by its own name", (): void => {
  const buried: IAutoMovieGarmentCut = {
    ...patch, placements: { patch: { ...patch.placements["patch"]!, translation: { x: 0, y: -0.2, z: 0 } } },
  };
  const result = fitGarment(buried, support, left);
  assert.ok(!result.success);
  assert.ok(result.value);
  assert.ok(result.errors.some(({ axis, reason }) => axis === "pieces[patch].placement" && /inside the body/u.test(reason)));
});

test("a piece asks its wearer for the ring that it goes round, and begins flat without it", (): void => {
  const blanket: IAutoMovieGarmentCut = { ...patch, placements: { patch: { ...patch.placements["patch"]!, around: "barrel" } } };
  const result = fitGarment(blanket, support, left);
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
  const given: IAutoMovieGarmentSolver.IWearSupport = {
    ...support, wearer: { ...block, rings: { axis } }, gravity: { x: 0, y: 0, z: 0 },
  };
  const named = (around: string): IAutoMovieGarmentCut => ({
    ...cut, placements: { ...cut.placements, patch: { ...placed, around } },
  });
  const plain = fitGarment(cut, given, left);
  const flatReads: number = reads;
  reads = 0;
  const transverse = fitGarment(named("axis"), given, left);
  assert.equal(reads, 1);
  reads = 0;
  const missing = fitGarment(named("missing"), given, left);
  assert.equal(reads, 1);
  assert.ok(plain.value && transverse.value && missing.value);
  assert.ok(!missing.success);
  assert.ok(missing.errors.some(({ axis }) => axis === "pieces[patch].placement.around"));
  assert.deepEqual(missing.value, plain.value);
  assert.deepEqual(fitGarment(cut, given, left), plain);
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

for (const thickness of [fabric.thickness, 0.01])
  for (const copies of [1, 22])
    test(`a ${thickness} m pad and a remote stack of ${copies} plies cannot conceal a thin open seam`, () => {
      const labels = ["west", "east", "pad", "stack"];
      const one = patch.pattern.panels[0]!;
      const placed = patch.placements.patch!;
      const square = flat.map(({ x, y }) => ({ x: x / 10, y: y / 10 }));
      const given: IAutoMovieGarmentSolver.IWearSupport = {
        ...support, wearer: { positions: [], indices: [], joints: {} },
        gravity: { x: 0, y: 0, z: 0 }, moves: { stitches: 1 / 60, weight: 1 / 60 },
      };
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
      const result = fitGarment(cut, given, left);
      assert.ok(result.value);
      assert.ok(!result.success);
      const seam = result.errors.find(({ axis, reason }) => axis === "at" && reason.includes('the seam at "west"'));
      assert.ok(seam);
      const { reason } = seam;
      assert.ok(Math.abs(Number(/began with a gap of (\S+)/u.exec(reason)?.[1]) - 0.12) < 1e-12);
      assert.ok(Number(/is kept (\S+) m apart/u.exec(reason)?.[1]) > 0.0015);
      assert.ok(Number(/maximum extension was (\S+)/u.exec(reason)?.[1]) < 1e-12);
      assert.ok(reason.includes(`and ${result.value.extension} after settling`));
      // Only copies on the open seam move when it is joined. The middle
      // of either square keeps its position despite the renumbering.
      const joining = reason.split("At the peak after joining, ")[1];
      assert.ok(joining, reason);
      const changes = [...joining.matchAll(/vertex (\d+) at \(([^)]+)\) moved from \(([^)]+)\) to \(([^)]+)\)/gu)];
      assert.equal(changes.length, 3, reason);
      const rows = changes.map((change) => Number(change[1]));
      assert.ok(rows.includes(4) || rows.includes(9));
      assert.ok(rows.some((row) => [1, 2, 5, 8].includes(row)));
      for (const [, vertex, chart, from, to] of changes) {
        const row = Number(vertex);
        const { x, y } = square[row % 5]!;
        assert.deepEqual(chart!.split(", ").map(Number), [x, y]);
        const start = from!.split(", ").map(Number);
        const end = to!.split(", ").map(Number);
        if (row === 1 || row === 2) assert.ok(end[0]! > start[0]!);
        else if (row === 5 || row === 8) assert.ok(end[0]! < start[0]!);
        else assert.deepEqual(end, start);
      }
      assert.equal(seam.expected, reason);
    });

test("a flat seam whose mean height grazes a raised obstacle closes over it instead of pinning against the ridge", (): void => {
  const radius: number = 0.02;
  const sides: number = 16;
  const half: number = 0.06;
  const barPositions: number[] = [-half, half].flatMap((x) =>
    Array.from({ length: sides }, (_, k) => {
      const turn: number = (2 * Math.PI * k) / sides;
      return [
        x,
        radius * AutoMovieGeometryMath.cos(turn),
        radius * AutoMovieGeometryMath.sin(turn),
      ];
    }).flat(),
  );
  const barIndices: number[] = Array.from({ length: sides }, (_, k) => {
    const next: number = (k + 1) % sides;
    return [
      k, next, sides + k, sides + k, next, sides + next,
      ...(k > 0 && next > 0 ? [sides, sides + k, sides + next, 0, next, k] : []),
    ];
  }).flat();
  const rows: number = 4;
  const wide: number = 0.03;
  const high: number = 0.04;
  const stripFlat = Array.from({ length: 2 * (rows + 1) }, (_, i) => ({
    x: (i % 2) * wide,
    y: (Math.floor(i / 2) * high) / rows,
  }));
  const stripIndices: number[] = Array.from({ length: rows }, (_, row) =>
    [0, 1, 2, 1, 3, 2].map((corner) => 2 * row + corner),
  ).flat();
  const count: number = stripFlat.length;
  const topLeft: number = 2 * rows;
  const topRight: number = 2 * rows + 1;
  const ordered = new Map<number, number>();
  const packedParticles: number[] = Array.from({ length: 2 * count }, (_, row) => {
    const head: number = row === count + topLeft ? topLeft : row === count + topRight ? topRight : row;
    if (!ordered.has(head)) ordered.set(head, ordered.size);
    return ordered.get(head)!;
  });
  const panel = patch.pattern.panels[0]!;
  const topology: IAutoMovieGarmentTopology = {
    flat: [...stripFlat, ...stripFlat],
    panels: [...stripFlat.map(() => "front"), ...stripFlat.map(() => "back")],
    particles: packedParticles,
    indices: [...stripIndices, ...stripIndices.map((i) => i + count)],
    masses: new Array<number>(ordered.size).fill((fabric.density * wide * high) / (2 * count)),
    seams: [{ id: "crest", a: [topLeft, topRight], b: [count + topLeft, count + topRight], notches: [null, null] }],
    rims: [],
  };
  const makeCut = (frontTop: number, backTop: number): IAutoMovieGarmentCut => ({
    ...patch,
    pattern: { panels: [{ ...panel, id: "front" }, { ...panel, id: "back" }] },
    topology,
    placements: {
      front: { pivot: { x: 0, y: high }, translation: { x: -wide / 2, y: frontTop, z: radius + 0.008 }, turn: { y: 0, z: 0 } },
      back: { pivot: { x: 0, y: high }, translation: { x: -wide / 2, y: backTop, z: -(radius + 0.008) }, turn: { y: 0, z: 0 } },
    },
  });
  const given: IAutoMovieGarmentSolver.IWearSupport = {
    ...support,
    wearer: { positions: barPositions, indices: barIndices, joints: {} },
    clearance: 0.0013,
    deviation: 0.0005,
    gravity: { x: 0, y: 0, z: 0 },
  };
  // Mean top height 0.02075 lies +0.75 mm above the unraised bar (radius 0.02),
  // inside the raised bar + cloth contact reach (~1.57 mm). The seam must lift over
  // the bar and close without any seam-gap error or unsettled motion warning.
  const grazing = fitGarment(makeCut(0.024, 0.0175), given, left);
  assert.ok(grazing.success, grazing.success ? "" : JSON.stringify(grazing));
  assert.equal(grazing.warnings, undefined, JSON.stringify(grazing.warnings));
  assert.ok(grazing.value.positions[3 * packedParticles[topLeft]! + 1]! > radius + 0.0013);
  // Positive control: a seam well above the raised bar still keeps its shared height during drawing.
  const clearPrepared = wearGarment(makeCut(0.032, 0.032), given, left, []);
  assert.ok(clearPrepared.success);
  const clearDrawn = clearPrepared.value.draw();
  assert.ok(clearDrawn);
  for (const row of [topLeft, topRight, count + topLeft, count + topRight])
    assert.ok(Math.abs(clearDrawn.value[3 * row + 1]! - 0.032) <= 0.0005);
  const clearWorn = clearPrepared.value.finish(clearPrepared.value.hang(clearDrawn));
  assert.ok(clearWorn.success, clearWorn.success ? "" : JSON.stringify(clearWorn));
});
