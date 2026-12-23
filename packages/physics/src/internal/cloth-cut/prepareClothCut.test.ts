import { nclose } from "@automovie/config";
import type { IAutoMovieGarmentTopology, IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IClothParent } from "./IClothParent";
import { expandClothParents } from "./expandClothParents";
import { labelClothIslands } from "./labelClothIslands";
import { prepareClothCut } from "./prepareClothCut";

const [SIDE, CELLS, DENSITY]: [number, number, number] = [0.1, 5, 0.2];
/** Roundoff of sums of areas and coordinates below a metre. */
const ROUNDOFF: number = 1e-12;

/** Square panels beside each other, sewn along their common sides, in one plane. */
function sheet(ids: readonly string[] = ["sheet"]): IAutoMovieGarmentTopology {
  const flat: IAutoMovieVector2[] = [];
  const panels: string[] = [];
  const particles: number[] = [];
  const indices: number[] = [];
  const row: number = CELLS + 1;
  for (const [at, id] of ids.entries()) {
    const base: number = flat.length;
    for (let i: number = 0; i <= CELLS; ++i)
      for (let j: number = 0; j <= CELLS; ++j) {
        flat.push({ x: SIDE * i / CELLS, y: SIDE * j / CELLS });
        panels.push(id);
        particles.push((at * CELLS + i) * row + j);
        if (i === CELLS || j === CELLS) continue;
        const a: number = base + row * i + j;
        indices.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
      }
  }
  const columns: number = ids.length * CELLS;
  const masses: number[] = new Array<number>((columns + 1) * row).fill(0);
  for (const draw of indices) masses[particles[draw]!]! += DENSITY * (SIDE / CELLS) ** 2 / 6;
  const steps = (count: number, at: (i: number) => number): number[] => Array.from({ length: count }, (_, i) => at(i));
  const cycle: [string, number[]][] = [
    ["low", steps(columns, (i) => row * i)], ["right", steps(CELLS, (j) => row * columns + j)],
    ["high", steps(columns, (i) => row * (columns - i) + CELLS)], ["left", steps(CELLS, (j) => CELLS - j)],
  ];
  return {
    flat, panels, particles, indices, masses,
    seams: ids.slice(1).map((id, i) => ({
      id, a: steps(row, (j) => (i + 1) * row * row - row + j), b: steps(row, (j) => (i + 1) * row * row + j),
      notches: steps(row, () => 0).map(() => null),
    })),
    rims: [{ particles: cycle.flatMap(([, own]) => own), names: cycle.flatMap(([name, own]) => own.map(() => name)) }],
  };
}

/** Lead a cut from one point to another at once. */
function slit(cutter: ReturnType<typeof prepareClothCut>, id: string, from: IAutoMovieVector2, to: IAutoMovieVector2, panel: string = "sheet"): string {
  const start: number | null = cutter.begin(panel, from, to);
  assert.ok(start !== null);
  return cutter.walk(id, start, to, 0).state;
}

function pieces(topology: IAutoMovieGarmentTopology): number {
  return new Set(labelClothIslands(topology)).size;
}

/** Check that a cut cloth has the area, the mass and the coordinates of the whole one. */
function admit(whole: IAutoMovieGarmentTopology, cut: IAutoMovieGarmentTopology, parents: readonly IClothParent[]): void {
  let area: number = 0;
  for (let i: number = 0; i < cut.indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => cut.flat[cut.indices[i + k]!]!) as [IAutoMovieVector2, IAutoMovieVector2, IAutoMovieVector2];
    const twice: number = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    assert.ok(twice > 0, `face ${i / 3} is turned over`);
    area += twice / 2;
  }
  const count: number = new Set(whole.panels).size;
  assert.ok(nclose(area, count * SIDE * SIDE, ROUNDOFF), `${area}`);
  assert.ok(nclose(cut.masses.reduce((a, b) => a + b, 0), count * DENSITY * SIDE * SIDE, ROUNDOFF));
  assert.ok(cut.masses.every((mass) => mass > 0));
  // The panels lie beside each other, so a particle has one place in their common plane.
  const order: string[] = [...new Set(whole.panels)];
  const place = (topology: IAutoMovieGarmentTopology, draw: number): [number, number] =>
    [topology.flat[draw]!.x + SIDE * order.indexOf(topology.panels[draw]!), topology.flat[draw]!.y];
  const row: number[] = new Array<number>(2 * whole.masses.length).fill(0);
  for (const [draw, particle] of whole.particles.entries()) row.splice(2 * particle, 2, ...place(whole, draw));
  const known: Float64Array = expandClothParents(row, 2, parents);
  assert.equal(known.length, 2 * cut.masses.length);
  for (const [draw, particle] of cut.particles.entries())
    for (const [axis, value] of place(cut, draw).entries()) assert.ok(nclose(value, known[2 * particle + axis]!, ROUNDOFF));
}

test("a cut from border to border parts the cloth in two, and both pieces keep their rims", () => {
  const whole = sheet();
  const cutter = prepareClothCut(whole, DENSITY);
  assert.equal(cutter.changed(), false);
  assert.equal(slit(cutter, "slit", { x: -0.01, y: 0.041 }, { x: 0.11, y: 0.063 }), "left");
  assert.equal(cutter.changed(), true);
  const { topology, parents, lips } = cutter.open();
  assert.equal(cutter.changed(), false);
  admit(whole, topology, parents);
  assert.equal(pieces(topology), 2);
  assert.equal(topology.rims.length, 2);
  assert.deepEqual(topology.rims.map(({ names }) => [...new Set(names)].sort()).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)),
    [["cut/slit", "high", "left", "right"], ["cut/slit", "left", "low", "right"]]);
  assert.ok(lips.length > 0 && lips.every(({ parted }) => parted[0] && parted[1]));
});

test("cut cloth keeps the plies of the place that it was cut at", () => {
  const plain = sheet();
  const plies = (at: IAutoMovieVector2): number => 1 + 10 * at.x + 5 * at.y;
  const cutter = prepareClothCut({ ...plain, plies: plain.flat.map(plies) }, DENSITY);
  slit(cutter, "slit", { x: 0.031, y: 0.027 }, { x: 0.063, y: 0.071 });
  const { topology } = cutter.open();
  assert.ok(topology.flat.length > plain.flat.length);
  for (const [i, at] of topology.flat.entries()) assert.ok(nclose(topology.plies![i]!, plies(at), ROUNDOFF));
  // Of a linear field the mean over the square is the value in its middle.
  const mass: number = DENSITY * SIDE * SIDE * plies({ x: SIDE / 2, y: SIDE / 2 });
  assert.ok(nclose(topology.masses.reduce((a, b) => a + b, 0), mass, ROUNDOFF));
});

test("a cut inside the cloth opens a hole and leaves its ends whole", () => {
  const whole = sheet();
  const cutter = prepareClothCut(whole, DENSITY);
  const [from, to] = [{ x: 0.031, y: 0.052 }, { x: 0.074, y: 0.0465 }];
  const start = cutter.begin("sheet", from, to)!;
  // The blade is not through the first face yet.
  const waiting = cutter.walk("slit", start, to, 0.0415);
  assert.deepEqual(waiting, { vertex: start, state: "waiting" });
  const on = cutter.walk("slit", start, to, 0.02);
  assert.equal(on.state, "waiting");
  assert.equal(cutter.walk("slit", on.vertex, to, 0).state, "arrived");
  const { topology, parents, lips } = cutter.open();
  admit(whole, topology, parents);
  assert.equal(pieces(topology), 1);
  assert.equal(topology.rims.length, 2);
  assert.equal(topology.rims.filter(({ names }) => names.every((name) => name === "cut/slit")).length, 1);
  assert.equal(lips.filter(({ parted }) => !parted[0] || !parted[1]).length, 4);
});

test("a second cut crosses the open lips of the first one", () => {
  const whole = sheet();
  const cutter = prepareClothCut(whole, DENSITY);
  slit(cutter, "across", { x: -0.01, y: 0.041 }, { x: 0.11, y: 0.063 });
  const first = cutter.open();
  slit(cutter, "along", { x: 0.057, y: -0.01 }, { x: 0.046, y: 0.11 });
  const second = cutter.open();
  admit(whole, second.topology, [...first.parents, ...second.parents]);
  assert.equal(pieces(second.topology), 4);
});

test("a cut to a seam divides the other panel's side too, and stops there", () => {
  const whole = sheet(["L", "R"]);
  const cutter = prepareClothCut(whole, DENSITY);
  assert.equal(slit(cutter, "slit", { x: -0.01, y: 0.049 }, { x: 0.11, y: 0.051 }, "L"), "left");
  const { topology, parents } = cutter.open();
  admit(whole, topology, parents);
  assert.equal(pieces(topology), 1);
  // A side left undivided on the other panel would be a rim of its own.
  assert.equal(topology.rims.length, 1);
  const [seam] = topology.seams;
  assert.equal(seam!.a.length, CELLS + 2);
  assert.equal(seam!.notches.length, seam!.a.length);
  assert.deepEqual(seam!.a.map((draw) => topology.particles[draw]), seam!.b.map((draw) => topology.particles[draw]));
});

test("folds and named sites stay on the material that they were drawn on", () => {
  const row: number = CELLS + 1;
  const plain = sheet();
  const crease: [number, number][] = Array.from({ length: CELLS }, (_, j) => [2 * row + j, 2 * row + j + 1]);
  const whole: IAutoMovieGarmentTopology = {
    ...plain, folds: [{ id: "crease", degrees: 90, edges: crease }],
    sites: [{ type: "face", id: "badge", particles: [plain.indices[60]!, plain.indices[61]!, plain.indices[62]!],
      weights: [0.2, 0.3, 0.5], side: "outer", normal: "z", along: [1, 0] }],
  };
  const at = (topology: IAutoMovieGarmentTopology): number[] => {
    const site = topology.sites![0]!;
    assert.ok(site.type === "face");
    const corners = site.particles.map((particle) => topology.flat[topology.particles.indexOf(particle)]!);
    return (["x", "y"] as const).map((axis) => corners.reduce((sum, corner, k) => sum + site.weights[k]! * corner[axis], 0));
  };
  const cutter = prepareClothCut(whole, DENSITY);
  const before: number[] = at(whole);
  // Through the badge's own face.
  slit(cutter, "slit", { x: -0.01, y: before[1]! + 0.0031 }, { x: 0.11, y: before[1]! - 0.0027 });
  const { topology, parents } = cutter.open();
  admit(whole, topology, parents);
  for (const [axis, value] of at(topology).entries()) assert.ok(nclose(value, before[axis]!, ROUNDOFF));
  const edges = topology.folds![0]!.edges;
  const sides = new Set(topology.indices.map((a, i) => `${a}:${topology.indices[i % 3 === 2 ? i - 2 : i + 1]}`));
  let length: number = 0;
  // Every piece of the crease still lies along sides of the cloth.
  for (const [a, b] of edges) {
    assert.ok(sides.has(`${a}:${b}`) || sides.has(`${b}:${a}`));
    length += Math.hypot(topology.flat[a]!.x - topology.flat[b]!.x, topology.flat[a]!.y - topology.flat[b]!.y);
  }
  assert.ok(nclose(length, SIDE, ROUNDOFF), `${length}`);
});

test("a cut close to the vertices takes them, and one beside the cloth takes nothing", () => {
  const whole = sheet();
  const cutter = prepareClothCut(whole, DENSITY);
  const y: number = 2 * SIDE / CELLS + 0.001;
  slit(cutter, "slit", { x: -0.01, y }, { x: 0.11, y });
  const { topology, parents } = cutter.open();
  admit(whole, topology, parents);
  assert.equal(pieces(topology), 2);
  assert.equal(topology.indices.length, whole.indices.length);
  assert.equal(topology.masses.length, whole.masses.length + CELLS + 1);
  assert.equal(cutter.begin("sheet", { x: -0.01, y: 0.2 }, { x: 0.11, y: 0.2 }), null);
  assert.equal(cutter.covers("sheet", { x: 0.05, y: 0.05 }), true);
  assert.equal(cutter.covers("sheet", { x: 0.05, y: 0.11 }), false);
});
