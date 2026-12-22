import { nclose } from "@automovie/config";
import type {
  IAutoMovieGarmentFabric, IAutoMovieGarmentPattern, IAutoMovieGarmentTopology, IAutoMovieVector2,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMoviePhysicsGarmentFabric as Fabric } from "../../garment/AutoMoviePhysicsGarmentFabric";
import type { IGarmentContacts } from "../garment-barrier/IGarmentContacts";
import { advanceGarmentPair } from "../garment-barrier/advanceGarmentPair";
import { prepareGarmentContacts } from "../garment-barrier/prepareGarmentContacts";
import { prepareGarmentFabric } from "../garment-fabric/prepareGarmentFabric";
import { findMisplacedOverlays } from "../garment-wear/findMisplacedOverlays";
import { listGarmentTies } from "./listGarmentTies";
import { minimizeGarment } from "./minimizeGarment";
import { prepareGarmentDescent } from "./prepareGarmentDescent";
import { prepareGarmentSystem } from "./prepareGarmentSystem";
import { prepareSparseLdl } from "./prepareSparseLdl";
import { projectGarmentSeams } from "./projectGarmentSeams";

/** Synthetic moduli of a light woven sheet. */
const fabric: IAutoMovieGarmentFabric = {
  id: "sheet", density: 0.2, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0,
};
const [LENGTH, WIDTH, COLUMNS, ROWS] = [0.4, 0.1, 16, 4];
const HELD: number = ROWS + 1;
const GRAVITY: number = 9.80665;

/** A flat strip whose first column is held. */
function sheet(): { topology: IAutoMovieGarmentTopology; potential: Fabric.IPotential } {
  const flat: IAutoMovieVector2[] = [];
  const indices: number[] = [];
  for (let i: number = 0; i <= COLUMNS; ++i)
    for (let j: number = 0; j <= ROWS; ++j) {
      flat.push({ x: LENGTH * i / COLUMNS, y: WIDTH * j / ROWS });
      if (i === COLUMNS || j === ROWS) continue;
      const a: number = HELD * i + j;
      indices.push(a, a + HELD, a + 1, a + 1, a + HELD, a + HELD + 1);
    }
  const masses: number[] = flat.map(() => 0);
  for (const i of indices) masses[i]! += fabric.density * LENGTH * WIDTH / indices.length;
  const pattern: IAutoMovieGarmentPattern = { panels: [{ id: "sheet", grain: { x: 1, y: 0 }, edges: [{
    id: "rim", opening: "rim", allowance: 0, points: [
      { x: 0, y: 0 }, { x: LENGTH, y: 0 }, { x: LENGTH, y: WIDTH }, { x: 0, y: WIDTH }, { x: 0, y: 0 },
    ],
  }] }] };
  const topology: IAutoMovieGarmentTopology = { flat, indices, masses, panels: flat.map(() => "sheet"),
    particles: flat.map((_, i) => i), seams: [], rims: [] };
  const prepared = Fabric.prepare(topology, pattern, fabric);
  assert.ok(prepared.success, JSON.stringify(prepared));
  return { topology, potential: prepared.value.potential() };
}

/**
 * Stitch the facing corners of two triangles 0.05 apart, with an optional wall
 * between them, and return how far apart the corners end.
 */
function stitch(wall: boolean, acceleration: number): { result: ReturnType<typeof minimizeGarment>; gap: number } {
  const flat: IAutoMovieVector2[] = [1, -1].flatMap((side) => [
    { x: side * 0.025, y: 0 }, { x: side * 0.125, y: -side * 0.05 }, { x: side * 0.125, y: side * 0.05 },
  ]);
  const pattern: IAutoMovieGarmentPattern = { panels: [{ id: "sheet", grain: { x: 1, y: 0 }, edges: [] }] };
  const topology: IAutoMovieGarmentTopology = {
    flat, indices: [0, 1, 2, 3, 4, 5], masses: flat.map(() => fabric.density * 0.005 / 3),
    panels: flat.map(() => "sheet"), particles: flat.map((_, i) => i), seams: [], rims: [],
  };
  const prepared = Fabric.prepare(topology, pattern, fabric);
  assert.ok(prepared.success, JSON.stringify(prepared));
  const contacts = prepareGarmentContacts({
    count: 6, held: new Set(), indices: topology.indices, thickness: fabric.thickness, activation: 1e-3,
    sewn: [0, 1, 2, 0, 3, 4],
    rest: (a, b) => Math.hypot(flat[a]!.x - flat[b]!.x, flat[a]!.y - flat[b]!.y),
    obstacles: wall
      ? [{ clearance: 0.002, positions: [0, -1, -1, 0, 1, -1, 0, 0, 1], indices: [0, 1, 2] }]
      : [],
  });
  contacts.positions.set(flat.flatMap(({ x, y }) => [x, 0, y]));
  const result = minimizeGarment({
    potential: prepared.value.potential(), contacts, masses: topology.masses, held: new Set(), weight: 0,
    activation: 1e-3, offset: 0.002, acceleration, steps: 900, levels: [], stitches: [[0, 3]],
    close: (positions): Float64Array => {
      const joined: Float64Array = positions.slice();
      for (let k: number = 0; k < 3; ++k) {
        const mean: number = (positions[k]! + positions[9 + k]!) / 2;
        joined.set([mean], k);
        joined.set([mean], 9 + k);
      }
      return joined;
    },
  });
  const { positions: p } = contacts;
  return { result, gap: Math.hypot(p[0]! - p[9]!, p[1]! - p[10]!, p[2]! - p[11]!) };
}

/** Let the strip fall from level onto an optional ledge and return its load on the hand. */
function hang(ledge: boolean, wrapped: boolean = false): { result: ReturnType<typeof minimizeGarment>; contacts: IGarmentContacts; load: number } {
  const { topology, potential } = sheet();
  const { flat, indices, masses } = topology;
  const held: ReadonlySet<number> = new Set(Array.from({ length: HELD }, (_, i) => i));
  const contacts = prepareGarmentContacts({
    count: flat.length, held, indices, thickness: fabric.thickness, activation: 1e-3,
    rest: (a, b) => Math.hypot(flat[a]!.x - flat[b]!.x, flat[a]!.y - flat[b]!.y),
    obstacles: ledge
      ? [{ clearance: 0.002, positions: [0.15, -0.02, -0.1, 0.15, -0.02, 0.2, 0.25, -0.02, 0.2, 0.25, -0.02, -0.1], indices: [0, 1, 2, 0, 2, 3] }]
      : [],
  });
  contacts.positions.set(flat.flatMap(({ x, y }) => [x, 0, y]));
  const result = minimizeGarment({
    potential, contacts, masses, held, weight: GRAVITY, activation: 1e-3, offset: 0.002,
    acceleration: 0.01, steps: 900, wrapped,
  });
  const gradient: Float64Array = new Float64Array(3 * flat.length);
  assert.ok(potential.evaluate(contacts.positions.slice(0, 3 * flat.length), gradient).success);
  let load: number = 0;
  for (let i: number = 0; i < HELD; ++i) load += gradient[3 * i + 1]!;
  return { result, contacts, load };
}

describe("garmentNewton", () => {
  it("lets a wrapped cloth settle no longer than two seconds, where it lies nearly at rest", () => {
    const [still, settled] = [hang(true), hang(true, true)];
    assert.ok(settled.result.settled && settled.result.closed);
    // From half a second to two seconds in steps of 40 ms.
    assert.ok(settled.result.steps >= 13 && settled.result.steps <= 50, `${settled.result.steps}`);
    const [a, b] = [still, settled].map(({ contacts }) => contacts.positions);
    const apart: number = a!.reduce((most, v, i) => Math.max(most, Math.abs(v - b![i]!)), 0);
    assert.ok(apart < 0.003, `${apart}`);
  });

  it("assembles force and restores trial positions only for the cloth", () => {
    const { topology: { flat, indices, masses }, potential } = sheet();
    const held = new Set<number>();
    const contacts = prepareGarmentContacts({
      count: flat.length, held, indices, thickness: fabric.thickness, activation: 1e-3,
      rest: (a, b) => Math.hypot(flat[a]!.x - flat[b]!.x, flat[a]!.y - flat[b]!.y),
      obstacles: [{ clearance: 0.002, positions: [0, -1, 0, 1, -1, 0, 0, -1, 1], indices: [0, 1, 2] }],
    });
    const size: number = 3 * flat.length;
    contacts.positions.set(flat.flatMap(({ x, y }) => [x, 0, y]));
    const fixed = contacts.positions.slice(size);
    const solver = prepareGarmentDescent({
      potential, contacts, masses, held, activation: 1e-3, offset: 0.002, interval: 0.01, steps: 10,
    });
    solver.free.set(contacts.positions.subarray(0, size));
    solver.free[1] = -0.001;
    let coordinates: number = 0;
    solver.descend({ terms: [{
      energy: () => 0,
      force: (gradient) => { coordinates += gradient.length; },
      stiffen: () => {},
    }], gate: () => true });
    assert.equal(solver.progress().iterations, 1);
    assert.equal(coordinates, size);
    assert.ok(contacts.positions[1]! < 0);
    assert.deepEqual(contacts.positions.slice(size), fixed);
    assert.ok(contacts.steps.subarray(size).every((step) => step === 0));
  });

  it("solves a positive definite matrix and refuses any other", () => {
    // The upper triangle of [4 1 0; 1 3 2; 0 2 s]. Its determinant is 11 s - 16.
    const ldl = prepareSparseLdl(3, Int32Array.of(0, 1, 3, 5), Int32Array.of(0, 0, 1, 1, 2));
    const x: Float64Array = Float64Array.of(6, 13, 19);
    assert.ok(ldl.factor(Float64Array.of(4, 1, 3, 2, 5)));
    ldl.solve(x);
    for (const [i, value] of [1, 2, 3].entries()) assert.ok(nclose(x[i]!, value, 1e-14));
    assert.ok(!ldl.factor(Float64Array.of(4, 1, 3, 2, 1)));
    assert.ok(!ldl.factor(Float64Array.of(4, 1, 3, 2, NaN)));
    assert.ok(!ldl.factor(Float64Array.of(0, 1, 3, 2, 5)));
    assert.ok(ldl.factor(Float64Array.of(4, 1, 3, 2, 2)));
  });

  it("assembles free particles only and reports an indefinite tangent", () => {
    const system = prepareGarmentSystem(Uint8Array.of(1, 0, 0, 0, 0));
    const unit = (s: number): Float64Array => Float64Array.of(s, 0, 0, 0, s, 0, 0, 0, s);
    const chain = (last: number): void => {
      system.clear();
      system.add(1, 0, unit(-7));
      for (let i: number = 1; i < 5; ++i) system.add(i, i, unit(i === 4 ? last : 2));
      for (let i: number = 2; i < 5; ++i) system.add(i, i - 1, Float64Array.of(-1, 0.1, 0, 0, -1, 0, 0, 0, -1));
    };
    chain(2);
    const side: Float64Array = Float64Array.from({ length: 15 }, (_, i) => i < 3 ? 9 : Math.sin(i));
    const given: Float64Array = side.slice();
    const residual: number | null = system.solve(side);
    assert.ok(residual !== null && residual < 1e-14);
    assert.deepEqual(side.slice(0, 3), given.slice(0, 3));
    for (let i: number = 1; i < 5; ++i)
      for (let a: number = 0; a < 3; ++a) {
        const at = (j: number, b: number): number => j < 1 || j > 4 ? 0 : side[3 * j + b]!;
        let sum: number = 2 * at(i, a) - at(i - 1, a) - at(i + 1, a);
        if (a === 0) sum += 0.1 * at(i - 1, 1);
        if (a === 1) sum += 0.1 * at(i + 1, 0);
        assert.ok(nclose(sum, given[3 * i + a]!, 1e-13));
      }
    chain(-1);
    const kept: Float64Array = given.slice();
    assert.equal(system.solve(kept), null);
    assert.deepEqual(kept, given);
  });

  it("gives the exact tangent of a taut sheet and never less along any direction", () => {
    const { topology: { flat }, potential } = sheet();
    const size: number = 3 * flat.length;
    const curvature = (x: Float64Array, direction: Float64Array): [number, number] => {
      let projected: number = 0;
      potential.tangent(x, (row, column, values): void => {
        assert.ok(row >= column);
        for (let p: number = 0; p < 3; ++p)
          for (let q: number = 0; q < 3; ++q)
            projected += (row === column ? 1 : 2) * values[3 * p + q]! * direction[3 * row + p]! * direction[3 * column + q]!;
      });
      const h: number = 1e-6;
      const slope = (t: number): number => {
        const gradient: Float64Array = new Float64Array(size);
        assert.ok(potential.evaluate(x.map((value, i) => value + t * direction[i]!), gradient).success);
        return gradient.reduce((sum, value, i) => sum + value * direction[i]!, 0);
      };
      return [projected, (slope(h) - slope(-h)) / (2 * h)];
    };
    const taut: Float64Array = Float64Array.from(flat.flatMap(({ x, y }) => [1.05 * x, 0, 1.03 * y]));
    const slack: Float64Array = Float64Array.from(flat.flatMap(({ x, y }) => [0.97 * x, 0.1 * x * x, 0.98 * y]));
    for (let seed: number = 1; seed < 6; ++seed) {
      const direction: Float64Array = Float64Array.from({ length: size }, (_, i) => Math.sin(seed * i + seed));
      const [projected, exact] = curvature(taut, direction);
      assert.ok(nclose(projected, exact, 1e-5 * exact), `${projected} vs ${exact}`);
      const [most, least] = curvature(slack, direction);
      assert.ok(most > 0 && most >= least - 1e-5 * Math.abs(least));
    }
  });

  it("hangs a sheet from its held edge, and rests it on a ledge without touching", () => {
    const free = hang(false);
    // The hand carries the free particles through the cloth, not its own.
    const mass: number = sheet().topology.masses.slice(HELD).reduce((sum, m) => sum + m, 0);
    assert.ok(free.result.settled, JSON.stringify(free.result));
    assert.ok(nclose(free.load, mass * GRAVITY, 0.01 * mass));
    const held = hang(true);
    assert.ok(held.result.settled, JSON.stringify(held.result));
    assert.ok(held.load < 0.9 * mass * GRAVITY);
    const size: number = 3 * sheet().topology.flat.length;
    const tip = (positions: Float64Array): number => positions[size - 2]!;
    assert.ok(tip(free.contacts.positions) < tip(held.contacts.positions));
    for (let i: number = 0; i < size; i += 3)
      if (held.contacts.positions[i]! > 0.15 && held.contacts.positions[i]! < 0.25)
        assert.ok(held.contacts.positions[i + 1]! > -0.02 + 0.002);
  });

  it("rests a folded sheet at its fold's angle, with the outer faces together", () => {
    const { topology: { flat, ...topology } } = sheet();
    const column: number = COLUMNS / 2;
    const middle: number = LENGTH * column / COLUMNS;
    const edges: [number, number][] = Array.from({ length: ROWS }, (_, j) =>
      [HELD * column + j, HELD * column + j + 1]);
    // The same sheet cut along the fold and sewn there. The fold is stated on the
    // near piece alone.
    const copies: number[] = Array.from({ length: HELD }, (_, j) => HELD * column + j);
    const far = (face: number): boolean =>
      topology.indices.slice(3 * face, 3 * face + 3).some((v) => flat[v]!.x > middle);
    const cut = {
      ...topology, flat: [...flat, ...copies.map((v) => flat[v]!)],
      particles: [...topology.particles, ...copies],
      panels: [...flat.map(({ x }) => x > middle ? "far" : "sheet"), ...copies.map(() => "far")],
      indices: topology.indices.map((v, i) => far(Math.floor(i / 3)) && copies.includes(v)
        ? flat.length + copies.indexOf(v) : v),
    };
    /** Bending energy and reaction of the sheet with its far half turned about the fold. */
    const bend = (rest: number, turned: number, sewn = false): { bending: number; pull: number } => {
      const prepared = prepareGarmentFabric(
        { ...(sewn ? cut : { ...topology, flat }), folds: [{ id: "roll", degrees: rest, edges }] },
        { panels: ["sheet", "far"].map((id) => ({ id, grain: { x: 1, y: 0 }, edges: [] })) }, fabric,
      );
      assert.ok(prepared.success, JSON.stringify(prepared));
      const angle: number = turned * Math.PI / 180;
      // Counterclockwise faces face +Z, so a wing that rises turns toward its outer side.
      const xyz: Float64Array = Float64Array.from(flat.flatMap(({ x, y }) => x <= middle ? [x, y, 0]
        : [middle + Math.cos(angle) * (x - middle), y, Math.sin(angle) * (x - middle)]));
      const gradient: Float64Array = new Float64Array(xyz.length);
      const energy = prepared.value.potential().evaluate(xyz, gradient);
      assert.ok(energy.success, JSON.stringify(energy));
      return { bending: energy.value.bending, pull: Math.max(...gradient.map(Math.abs)) };
    };
    const flatness: number = bend(0, 60).bending;
    assert.ok(flatness > 0);
    for (const angle of [60, -60]) {
      for (const sewn of [false, true]) {
        const resting = bend(angle, angle, sewn);
        assert.ok(resting.bending < 1e-20 * flatness && resting.pull < 1e-9, JSON.stringify({ sewn, resting }));
      }
      // The energy is quadratic in the angle away from rest.
      assert.ok(nclose(bend(angle, 0).bending, flatness, 1e-9 * flatness));
      assert.ok(nclose(bend(angle, -angle).bending, 4 * flatness, 1e-9 * flatness));
    }
  });

  it("names the one-cell strips that would bend across their width under their own weight", () => {
    const strip = (width: number): number => {
      const flat: IAutoMovieVector2[] = Array.from({ length: 10 }, (_, i) => ({ x: 0.05 * Math.floor(i / 2), y: width * (i % 2) }));
      const indices: number[] = Array.from({ length: 4 }, (_, i) => [2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3]).flat();
      const prepared = prepareGarmentFabric({ flat, indices, masses: flat.map(() => 1), panels: flat.map(() => "sheet"),
        particles: flat.map((_, i) => i), seams: [], rims: [] }, { panels: [{ id: "sheet", grain: { x: 1, y: 0 }, edges: [] }] }, fabric);
      assert.ok(prepared.success, JSON.stringify(prepared));
      // Every face along the strip still bears its bending on its hinges.
      const bent: Float64Array = Float64Array.from(flat.flatMap(({ x, y }) => [x, y, x * x]));
      const energy = prepared.value.potential().energy(bent);
      assert.ok(energy.success && energy.value.bending > 0);
      return prepared.value.unresolvedFaces.length;
    };
    const length: number = Math.cbrt(fabric.bending / (fabric.density * GRAVITY));
    assert.equal(strip(0.9 * length), 0);
    assert.equal(strip(1.1 * length), 8);
  });

  it("holds an overstretched sheet harder until it slackens again", () => {
    const { topology } = sheet();
    const pattern = { panels: [{ id: "sheet", grain: { x: 1, y: 0 }, edges: [] }] };
    const fitted = prepareGarmentFabric(topology, pattern, fabric, { stretch: 0.5, activation: 0.001 });
    assert.ok(fitted.success);
    const potential = fitted.value.potential();
    const pull = (stretch: number): Float64Array =>
      Float64Array.from(topology.flat.flatMap(({ x, y }) => [stretch * x, y, 0]));
    const read = (): number => {
      const energy = potential.energy(pull(1.6));
      assert.ok(energy.success);
      return energy.value.membrane;
    };
    assert.ok(potential.tension(pull(1.6)).every((strain) => nclose(strain, 0.6, 1e-12)));
    assert.ok(nclose(potential.stretch, 0.5, 1e-12));
    const before = read();
    // Within the limit and close to it nothing changes.
    potential.hold(pull(1.499));
    assert.equal(read(), before);
    potential.hold(pull(1.6));
    const once = read();
    assert.ok(once > before);
    potential.hold(pull(1.499));
    assert.equal(read(), once);
    potential.hold(pull(1.6));
    assert.ok(read() > once);
    potential.hold(pull(1));
    assert.equal(read(), before);
    assert.deepEqual(fitted.value.fabric, fabric);
  });

  it("projects all copies clear of a convex corner with one contact traversal", () => {
    const positions = Float64Array.of(
      0.0024, 0, 0, 0, 0.0024, 0, 0.0024, 0, 0,
      0, 0, 0, -1, 0, 0, 0, -1, 0,
    );
    const steps = new Float64Array(positions.length);
    const target = Float64Array.of(0.0012, 0.0012, 0, 0.0012, 0.0012, 0, 0.0012, 0.0012, 0);
    let traversals = 0;
    const pairs = [0, 1, 2].map((i) => ({
      edges: false, vertices: [i, 3, 4, 5] as const, type: 0, offset: 0.002, parallel: 0,
    }));
    const contacts: IGarmentContacts = {
      positions, steps,
      impacts: () => assert.fail("a projection follows no impacts"),
      collect: () => { ++traversals; return pairs; },
      advance: (limit) => {
        for (let i = 0; i < target.length; ++i) steps[i] = target[i]! - positions[i]!;
        return Math.min(...pairs.map(({ vertices, offset }) =>
          advanceGarmentPair(false, vertices, positions, steps, offset, limit)));
      },
    };
    assert.ok(contacts.advance(1) < 1);
    assert.ok(projectGarmentSeams(contacts, [[0, 1], [2, 1]], target, 1));
    assert.equal(traversals, 1);
    assert.equal(contacts.advance(1), 1);
    assert.deepEqual(target.slice(0, 3), target.slice(3, 6));
    assert.deepEqual(target.slice(0, 3), target.slice(6, 9));
  });

  it("retains clearance on the first side when projecting a seam around an acute corner", () => {
    // Normals (1, 0) and (-3/5, 4/5) both point out from the origin.
    // Projecting onto the second plane alone loses the first clearance.
    const positions = Float64Array.of(
      0.0024, 0, 0, -0.00144, 0.00192, 0,
      0, 0, 0, -1, -1, 0, 0, -1, 0,
    );
    const target = Float64Array.of(0.00048, 0.00096, 0, 0.00048, 0.00096, 0);
    const steps = new Float64Array(positions.length);
    const pairs = [0, 1].map((i) => ({
      edges: false, vertices: [i, 2, 3, 4] as const, type: 0, offset: 0.002, parallel: 0,
    }));
    const contacts: IGarmentContacts = {
      positions, steps, collect: () => pairs,
      impacts: () => assert.fail("a projection follows no impacts"),
      advance: (limit) => {
        for (let i = 0; i < target.length; ++i) steps[i] = target[i]! - positions[i]!;
        return Math.min(...pairs.map(({ vertices, offset }) =>
          advanceGarmentPair(false, vertices, positions, steps, offset, limit)));
      },
    };
    assert.equal(projectGarmentSeams(contacts, [[0, 1]], target.slice(), 1), false);
    assert.ok(projectGarmentSeams(contacts, [[0, 1]], target, 4));
    assert.deepEqual(target.slice(0, 3), target.slice(3));
    assert.ok(target[0]! > 0.002 && -0.6 * target[0]! + 0.8 * target[1]! > 0.002);
    assert.equal(contacts.advance(1), 1);
  });

  it("travels as far as every other part may go while a wall stops one corner", () => {
    // Two free triangles under a pull of a metre per step: a wall stops the first.
    const flat: IAutoMovieVector2[] = [0, 1].flatMap((x) =>
      [{ x, y: 0 }, { x: x + 0.1, y: 0 }, { x, y: 0.1 }]);
    const indices: number[] = [0, 1, 2, 3, 4, 5];
    const masses: number[] = flat.map(() => fabric.density * 0.005 / 3);
    const prepared = Fabric.prepare(
      { flat, indices, masses, panels: flat.map(() => "sheet"), particles: flat.map((_, i) => i), seams: [], rims: [] },
      { panels: [{ id: "sheet", grain: { x: 1, y: 0 }, edges: [] }] },
      fabric,
    );
    assert.ok(prepared.success, JSON.stringify(prepared));
    const contacts = prepareGarmentContacts({
      count: 6, held: new Set(), indices, thickness: fabric.thickness, activation: 1e-3,
      rest: (a, b) => Math.hypot(flat[a]!.x - flat[b]!.x, flat[a]!.y - flat[b]!.y),
      obstacles: [{ clearance: 0.002, positions: [-0.5, -0.1, -0.5, -0.5, -0.1, 0.5, 0.5, -0.1, 0], indices: [0, 1, 2] }],
    });
    contacts.positions.set(flat.flatMap(({ x, y }) => [x, 0, y]));
    const solver = prepareGarmentDescent({
      potential: prepared.value.potential(), contacts, masses, held: new Set(), activation: 1e-3, offset: 0.002,
      interval: 0.04, steps: 200,
    });
    solver.free.set(contacts.positions.subarray(0, 18));
    for (let i: number = 1; i < 18; i += 3) solver.free[i]! -= 1;
    assert.equal(solver.descend({ terms: [], travelling: true }), true);
    for (let i: number = 1; i < 18; i += 3) {
      const height: number = contacts.positions[i]!;
      if (i < 9) assert.ok(height > -0.1 + 0.002 && height < -0.1 + 0.004, `${height}`);
      else assert.ok(nclose(height, -1, 2e-3), `${height}`);
    }
    // Nothing that a barrier would refuse to start from.
    assert.ok(contacts.collect().every(({ edges, vertices, offset }) =>
      advanceGarmentPair(edges, vertices, contacts.positions, new Float64Array(27), offset, 1) === 1));
  });

  it("holds a sewn-on piece one thickness off the face below, on the side it starts", () => {
    const corners: IAutoMovieVector2[] = [{ x: 0, y: 0 }, { x: 0.1, y: 0 }, { x: 0, y: 0.1 }];
    const flat: IAutoMovieVector2[] = [...corners, ...corners];
    const topology: IAutoMovieGarmentTopology = {
      flat, indices: [0, 1, 2, 3, 4, 5], masses: flat.map(() => fabric.density * 0.005 / 3),
      panels: flat.map(() => "sheet"), particles: flat.map((_, i) => i), seams: [], rims: [],
      overlays: [{ id: "patch", side: "outer", above: [3, 4, 5], below: [0, 1, 2] }],
    };
    const closures = [{ id: "low", left: 0, right: 3 }, { id: "high", left: 1, right: 5 }];
    assert.deepEqual(listGarmentTies({ ...topology, closures }, ["high"]), [[3, 0], [4, 1], [5, 2], [1, 5]]);
    for (const height of [0.01, -0.01]) {
      const start: number[] = flat.flatMap(({ x, y }, i) => [x, y, i < 3 ? 0 : height]);
      assert.equal(findMisplacedOverlays(topology, start).length, height > 0 ? 0 : 1);
      const prepared = Fabric.prepare(topology, { panels: [{ id: "sheet", grain: { x: 1, y: 0 }, edges: [] }] }, fabric);
      assert.ok(prepared.success, JSON.stringify(prepared));
      const contacts = prepareGarmentContacts({
        count: 6, held: new Set(), indices: topology.indices, thickness: fabric.thickness, activation: 1e-3, obstacles: [],
        rest: (a, b) => Math.hypot(flat[a]!.x - flat[b]!.x, flat[a]!.y - flat[b]!.y),
      });
      contacts.positions.set(start);
      const result = minimizeGarment({
        potential: prepared.value.potential(), contacts, masses: topology.masses, held: new Set(), weight: 0,
        activation: 1e-3, offset: 0.002, acceleration: 0.01, steps: 900, ties: listGarmentTies(topology),
      });
      assert.ok(result.settled, JSON.stringify(result));
      for (let i: number = 0; i < 3; ++i) {
        const gap: number = Math.sign(height) * (contacts.positions[3 * (i + 3) + 2]! - contacts.positions[3 * i + 2]!);
        assert.ok(gap > fabric.thickness && gap < fabric.thickness + 1e-3, `${gap}`);
      }
    }
  });

  it("joins stitched corners exactly, and reports a seam that a wall keeps open", () => {
    // An infinite limit on the residual calls any pose at rest, but closes no seam.
    for (const acceleration of [0, Infinity]) {
      const met = stitch(false, acceleration);
      assert.ok(met.result.settled && met.result.closed, JSON.stringify(met.result));
      assert.equal(met.gap, 0);
      const apart = stitch(true, acceleration);
      assert.ok(apart.result.settled && !apart.result.closed, JSON.stringify(apart.result));
      assert.ok(apart.gap > 2 * 0.002 && apart.gap < 2 * 0.003, `${apart.gap}`);
    }
  });
});
