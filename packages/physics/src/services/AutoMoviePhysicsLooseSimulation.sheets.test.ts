import type { IAutoMovieResolvedRig, IAutoMovieRigLoose, IAutoMovieRigLooseSheet, IAutoMovieRigMaterial, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../internal/findings/createFindingReport";
import { prepareLoose } from "../internal/loose-simulation/prepareLoose";
import { readYield } from "../internal/loose-simulation/readYield";
import { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

type IProps = AutoMoviePhysicsLooseSimulation.IProps;
type IBody = AutoMoviePhysicsLooseSimulation.IBody;

describe("Sheets and volumes that are moved", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const always = { start: 0, end: 100 };
  const GRAVITY: number = 9;
  const linen: IAutoMovieRigMaterial = { id: "linen", friction: 0.5, restitution: 0 };
  function curve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return { kind, width: values.length as 1 | 3 | 4, times: Float64Array.of(0, 100), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])) };
  }
  const stands = { place: curve("place", [0, 0, 0]), attitude: curve("attitude", [0, 0, 0, 1]) };
  /** One loose part on a root that stands at the origin. */
  function body(number: number, loose: IAutoMovieRigLoose): IBody {
    const rig: IAutoMovieResolvedRig = {
      rig: { type: "rig", id: `body${number}`, links: [{ id: "root", mass: null, solids: [] }], materials: [linen], loose: [loose] },
      digest: `body${number}`, links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    return { body: number, loose: [0], shape: [], rig, pieces: { body: number, interval: always, holder: -1, ...stands, coordinates: [], still: new Float64Array(0) } };
  }
  /** Points of a grid and its triangles, row by row. */
  function grid(columns: number, rows: number, place: (column: number, row: number) => readonly number[]): { readonly rest: Float64Array; readonly triangles: Uint32Array } {
    const rest: number[] = [];
    const triangles: number[] = [];
    for (let row: number = 0; row <= rows; ++row) for (let column: number = 0; column <= columns; ++column) rest.push(...place(column / columns, row / rows));
    for (let row: number = 0; row < rows; ++row)
      for (let column: number = 0; column < columns; ++column) {
        const a: number = row * (columns + 1) + column;
        triangles.push(a, a + 1, a + columns + 1, a + 1, a + columns + 2, a + columns + 1);
      }
    return { rest: Float64Array.from(rest), triangles: Uint32Array.from(triangles) };
  }
  function simulate(props: Pick<IProps, "bodies"> & Partial<IProps>): AutoMoviePhysicsLooseSimulation.ISimulated {
    const read = AutoMoviePhysicsLooseSimulation.simulate({
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: -GRAVITY, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 0.1 }, start: "settled", most: 1e12, ...props,
    });
    assert.ok(read.success, read.success ? "" : read.errors[0].reason);
    return read.value;
  }
  function near(found: number, wanted: number, most: number, what: string): void {
    assert.ok(Math.abs(found - wanted) <= most, `${what}: ${found} instead of ${wanted}`);
  }

  const [LONG, STRETCH, DENSITY]: readonly [number, number, number] = [0.4, 18, 0.5];

  test("loose sheets fall from their rest coordinates and a pinned edge stays at its carrier", () => {
    const duration: number = 1 / 32;
    const interval = { start: 0, end: duration };
    for (const [width, depth] of [[0.2, 0.2], [0.5, 0.1], [0.125, 0.75]] as const) {
      const mesh = grid(2, 2, (x, y) => [width * x, -depth * y, 0]);
      const original = mesh.rest.slice();
      const sheet: IAutoMovieRigLooseSheet = {
        ...mesh, type: "sheet", id: "cloth", thickness: 0.001, density: DENSITY,
        stretch: STRETCH, shear: STRETCH / 2, bend: 1e-6, material: "linen", damping: 0, fixed: [],
      };
      const free = simulate({ bodies: [body(0, sheet)], start: [], interval });
      const held = simulate({
        bodies: [body(0, { ...sheet, fixed: [{ link: "root", points: Uint32Array.of(0, 1, 2) }] })],
        start: [], interval,
      });
      assert.deepEqual(mesh.rest, original);
      assert.equal(free.end.length, 1);
      assert.equal(held.end.length, 1);
      for (const [i, value] of original.entries()) {
        const fall: number = i % 3 === 1 ? GRAVITY * duration * duration / 2 : 0;
        near(free.end[0]!.places[i]!, value - fall, 0.001, "free displacement");
        if (i < 9) near(held.end[0]!.places[i]!, value, 0.001, "fixed edge");
      }
      const resumed = simulate({
        bodies: [body(0, sheet)], start: free.end, interval: { start: duration, end: 2 * duration },
      });
      near(resumed.end[0]!.places[1]!, -2 * GRAVITY * duration * duration, 0.001, "resumed fall");
    }
  });

  /** A strip of 0.1 m width that hangs by its upper edge. A shear of half the stretch draws nothing in. */
  function strip(panels?: readonly { readonly from: number; readonly count: number; readonly stretch: number; readonly shear: number; readonly density: number }[]): IBody {
    return body(0, {
      type: "sheet", id: "strip", ...grid(2, 8, (x, y) => [0.1 * x, -LONG * y, 0]), thickness: 0.001, density: DENSITY, stretch: STRETCH, shear: STRETCH / 2, bend: 1e-6,
      material: "linen", damping: 0.95, fixed: [{ link: "root", points: Uint32Array.of(0, 1, 2) }], ...(panels ? { panels } : {}),
    });
  }

  for (const scale of [1, 2])
    for (const side of [-1, 1])
      test(`paired sheet points preserve their initial gap under ${side < 0 ? "tension" : "compression"} at scale ${scale}`, (): void => {
        const tolerance: number = 0.0001 * scale;
        const gap: number = side * 0.005 * scale;
        const edge: number = 0.05 * scale;
        const rest: Float64Array = Float64Array.from([0, gap].flatMap((y: number): number[] => [0, y, 0, edge, y, 0, 0, y, edge]));
        const sheet: IAutoMovieRigLooseSheet = {
          type: "sheet", id: "layers", rest, triangles: Uint32Array.of(0, 1, 2, 3, 4, 5),
          fixed: [{ link: "root", points: Uint32Array.of(0, 1, 2) }],
          thickness: 0.001 * scale, material: "linen", density: DENSITY, damping: 0,
          stretch: STRETCH, shear: STRETCH / 2, bend: 0,
          ...(scale === 2 && { thread: Float64Array.of(1, 0, 0, 1, 0, 0), across: STRETCH }),
        };
        const paired: IAutoMovieRigLooseSheet = { ...sheet, ties: Uint32Array.of(0, 3, 1, 4, 2, 5) };
        function observe(part: IAutoMovieRigLooseSheet): Float64Array {
          return simulate({
            bodies: [body(0, part)],
            start: [{ part: { body: 0, link: null, loose: 0 }, places: rest.slice(), speeds: new Float64Array(rest.length), rest: null, memory: new Float64Array(0) }],
            interval: { start: 0, end: 0.02 }, gravity: { x: 0, y: -GRAVITY * scale, z: 0 },
            tolerance: { distance: tolerance, angle: 0.1, time: 0.001 },
          }).end[0]!.places;
        }
        const free: Float64Array = observe(sheet);
        const held: Float64Array = observe(paired);
        for (const point of [3, 4, 5]) {
          const at: number = 3 * point + 1;
          assert.ok(free[at]! < gap - tolerance);
          near(held[at]! - held[at - 9]!, gap, tolerance, "separation of the layers");
        }
      });

  test("a hanging strip grows by its own weight as an elastic one does", (): void => {
    const { end } = simulate({ bodies: [strip()] });
    // Its pull falls evenly to nothing at the lower edge, so it grows by w L² / 2 k.
    near(end[0].places[3 * 25 + 1], -LONG - (DENSITY * GRAVITY * LONG ** 2) / (2 * STRETCH), 0.001, "height of the lower edge");
  });

  test("a run of triangles with twice the stretch and twice the weight grows by its own numbers", (): void => {
    // The lower half: 16 of 32 triangles.
    const { end } = simulate({ bodies: [strip([{ from: 16, count: 16, stretch: 2 * STRETCH, shear: STRETCH, density: 2 * DENSITY }])] });
    const [half, weight]: readonly [number, number] = [LONG / 2, DENSITY * GRAVITY];
    const upper: number = (weight * half ** 2) / (2 * STRETCH) + (2 * weight * half * half) / STRETCH;
    const lower: number = (2 * weight * half ** 2) / (2 * 2 * STRETCH);
    near(end[0].places[3 * 25 + 1], -LONG - upper - lower, 0.001, "height of the lower edge");
  });

  test("a run over the whole sheet is told for a shear that does not fit its stretch, and the sheet's own fabric is not", (): void => {
    const told = (own: number, count: number, shear: number) => {
      const sheet = strip([{ from: 0, count, stretch: STRETCH, shear, density: DENSITY }]).rig.rig.loose![0] as IAutoMovieRigLooseSheet;
      const report = createFindingReport("sheet");
      const prepared = prepareLoose(report, {
        bodies: [body(0, { ...sheet, shear: own })],
        led: [], holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: 0, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 / 60 }, start: "settled", most: 1e12,
      });
      const fabrics = prepared.meshes!.sheets[0]!.fabrics;
      assert.equal(fabrics.length, 32);
      for (const fabric of fabrics) assert.equal(fabric.shear, STRETCH / 2);
      return report.findings.map(({ kind, value }) => [kind, value]);
    };
    assert.deepEqual(told(STRETCH, 32, STRETCH), [["conflict", [0, 0, 0, STRETCH]]]);
    assert.deepEqual(told(STRETCH, 32, STRETCH / 2), []);
    assert.deepEqual(told(STRETCH, 16, STRETCH / 2), [["conflict", [0, 0, 16, STRETCH]]]);
  });

  test("a way of a stated length keeps a point of a sheet no farther away", (): void => {
    const { end } = simulate({
      bodies: [strip()], led: [{ body: 9, link: 0, solid: null, material: null, move: stands }],
      strands: [{
        statement: 3, during: always, over: [], length: curve("scalar", [LONG + 0.005]), breaks: null,
        a: { type: "points", body: 0, part: 0, points: Uint32Array.of(25), weights: Float64Array.of(1) }, b: { type: "link", body: 9, link: 0, at: { position: { x: 0.05, y: 0, z: 0 }, rotation: still } },
      }],
    });
    near(end[0].places[3 * 25 + 1], -LONG - 0.005, 0.001, "height of the held point");
  });

  test("a sheet without weight or damping comes to rest out of a strained begin", (): void => {
    const long: number = 1.03 * LONG;
    const { end } = simulate({
      bodies: [body(0, {
        type: "sheet", id: "strip", ...grid(2, 8, (x, y) => [0.1 * x, -LONG * y, 0]), thickness: 0.001, density: DENSITY, stretch: 1000, shear: 500, bend: 1e-6, material: "linen", damping: 0,
        fixed: [{ link: "root", points: Uint32Array.of(0, 1, 2, 24, 25, 26), at: Float64Array.of(0, 0, 0, 0.05, 0, 0, 0.1, 0, 0, 0, -long, 0, 0.05, -long, 0, 0.1, -long, 0) }],
      })],
      gravity: { x: 0, y: 0, z: 0 },
    });
    near(end[0].places[3 * 13 + 1], -long / 2, 0.001, "height of the middle");
  });

  test("a sheet without weight rests once the hold that draws it is shut", (): void => {
    const { end } = simulate({
      bodies: [body(0, { type: "sheet", id: "patch", ...grid(4, 4, (x, y) => [0.1 * x, -0.1 * y, 0]), thickness: 0.001, density: DENSITY, stretch: 1000, shear: 500, bend: 1e-4, material: "linen", damping: 0, fixed: [] })],
      led: [{ body: 9, link: 0, solid: null, material: null, move: stands }],
      holds: [{
        statement: 5, during: always, directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1), turns: false, closes: 1, breaks: null,
        a: { type: "points", body: 0, part: 0, points: Uint32Array.of(2), weights: Float64Array.of(1) }, b: { type: "link", body: 9, link: 0, at: { position: { x: 0.05, y: 0.2, z: 0 }, rotation: still } },
      }],
      gravity: { x: 0, y: 0, z: 0 },
    });
    near(end[0].places[3 * 2 + 1], 0.2, 0.001, "height of the held point");
  });

  test("a sheet comes to rest on a plate by half its thickness, and the plate bears its weight", async ({ annotate }): Promise<void> => {
    const { end, loads, loose: [blocks] } = simulate({
      bodies: [body(0, {
        type: "sheet", id: "cloth", ...grid(4, 4, (x, z) => [0.2 * x, 0.02, -0.2 * z]), thickness: 0.004, density: 1, stretch: 500, shear: 200, bend: 1e-4, material: "linen", damping: 0.9, fixed: [],
      })],
      led: [{ body: 9, link: 0, material: linen, solid: { kind: "box", id: "plate", material: "linen", halfExtents: { x: 1, y: 0.1, z: 1 }, transform: { position: { x: 0, y: -0.1, z: 0 }, rotation: still } }, move: stands }],
    });
    for (let point: number = 0; point < 25; ++point) near(end[0].places[3 * point + 1], 0.002, 0.001, `height of point ${point}`);
    const borne: number = loads.filter((load) => load.body === 9).reduce((sum, { force }) => sum + force.coefficients[4 * (3 * (force.times.length - 2) + 1)], 0);
    near(borne, -GRAVITY * 0.04, 0.02 * GRAVITY * 0.04, "push on the plate");
    assert.equal(blocks.at(-1)!.memory?.data, end[0].memory);
    const knots = blocks.map(({ places }) => places.length / 75);
    const buffers = new Set(blocks.flatMap(({ places, speeds }) => [places.buffer, speeds.buffer]));
    const bytes = [...buffers].reduce((sum, buffer) => sum + buffer.byteLength, 0);
    assert.equal(bytes, 2 * 300 * knots.reduce((a, b) => a + b, 0));
    const memory = end[0].memory.buffer;
    assert.ok(!buffers.has(memory));
    // Fixed fields before any additional rows for contacts.
    assert.ok(memory.byteLength >= 8 * (1 + 9 + 4 * 75 + 1 + 3 * 32 + 25 + 3 + 1));
    await annotate(JSON.stringify({ name: "sheet", points: 25, blocks: blocks.length, knots,
      places: bytes / 2, speeds: bytes / 2, memory: memory.byteLength }));
  });

  test("a run of triangles slides and creeps by its own material", (): void => {
    const [half, slope]: readonly [number, number] = [0.2, 0.5];
    const [sine, cosine]: readonly [number, number] = [slope, Math.sqrt(1 - slope * slope)];
    /** Two pieces of cloth side by side on a slope, of which only the second one is smooth. */
    const [rough, smooth] = [0, 1].map((side) => grid(2, 2, (x, z) => [0.3 * side + half * x, 0.0021, -half * z]));
    const cloth: IBody = body(0, {
      type: "sheet", id: "cloth", rest: Float64Array.of(...rough.rest, ...smooth.rest), triangles: Uint32Array.from([...rough.triangles, ...Array.from(smooth.triangles, (point) => point + 9)]),
      thickness: 0.004, density: 1, stretch: 5000, shear: 2500, bend: 1e-3, material: "linen", damping: 0, fixed: [], panels: [{ from: 8, count: 8, material: "silk" }],
    });
    const silk: IAutoMovieRigMaterial = { id: "silk", friction: 0, restitution: 0 };
    const plate: IAutoMovieRigMaterial = { id: "plate", restitution: 0, pairs: [{ with: "linen", friction: 1 }, { with: "silk", friction: 0 }] };
    const { end, assumed } = simulate({
      bodies: [{ ...cloth, rig: { ...cloth.rig, rig: { ...cloth.rig.rig, materials: [linen, silk] } } }],
      led: [{ body: 9, link: 0, material: plate, solid: { kind: "box", id: "plate", material: "plate", halfExtents: { x: 5, y: 0.1, z: 5 }, transform: { position: { x: 0, y: -0.1, z: 0 }, rotation: still } }, move: stands }],
      gravity: { x: sine * GRAVITY, y: -cosine * GRAVITY, z: 0 },
      start: [{ part: { body: 0, link: null, loose: 0 }, places: Float64Array.of(...rough.rest, ...smooth.rest), speeds: new Float64Array(54), rest: null, memory: new Float64Array(0) }],
      interval: { start: 0, end: 0.2 },
    });
    near(end[0].places[3 * 4], half / 2, 0.001, "place of the rough piece");
    near(end[0].places[3 * 13], 0.3 + half / 2 + (sine * GRAVITY * 0.2 ** 2) / 2, 0.005, "place of the smooth piece");
    assert.deepEqual(assumed.map(({ friction }) => friction).sort((a, b) => a - b), [0, 1]);
  });

  test("a sheet that sticks below a plate with less than its weight lets go, and tells where", (): void => {
    const hangs = grid(4, 4, (x, z) => [0.2 * x, -0.0019, -0.2 * z]);
    const { events } = simulate({
      bodies: [body(0, { type: "sheet", id: "cloth", ...hangs, thickness: 0.004, density: 1, stretch: 500, shear: 200, bend: 1e-4, material: "linen", damping: 0, fixed: [] })],
      led: [{ body: 9, link: 0, material: linen, solid: { kind: "box", id: "plate", material: "linen", halfExtents: { x: 1, y: 0.1, z: 1 }, transform: { position: { x: 0, y: 0.1, z: 0 }, rotation: still } }, move: stands }],
      contacts: [{ statement: 5, a: [{ body: 0, link: null, loose: 0 }], b: [{ body: 9, link: 0, loose: null }], during: always, response: "sticks", resists: null, breaks: (GRAVITY * 0.04) / 2 }],
      start: [{ part: { body: 0, link: null, loose: 0 }, places: hangs.rest, speeds: new Float64Array(hangs.rest.length), rest: null, memory: new Float64Array(0) }],
    });
    const gone = events.find(({ kind, statement }) => kind === "parted" && statement === 5);
    assert.ok(gone, "it lets go");
    near(gone.point.y, -0.002, 0.002, "height at which it lets go");
  });

  test("a sheet that passes another against half of its weight falls with half of the acceleration", (): void => {
    const falls = grid(4, 4, (x, z) => [0.2 * x - 0.1, 0, 0.1 - 0.2 * z]);
    const wall = grid(1, 1, (y, z) => [0.013, 2 * y - 1, 2 * z - 1]);
    const cloth = { thickness: 0.001, density: 1, stretch: 5000, shear: 2000, bend: 1, material: "linen", damping: 0 };
    const { end } = simulate({
      bodies: [body(0, { type: "sheet", id: "falling", ...falls, ...cloth, fixed: [] }), body(1, { type: "sheet", id: "wall", ...wall, ...cloth, fixed: [{ link: "root", points: Uint32Array.of(0, 1, 2, 3) }] })],
      contacts: [{ statement: 4, a: [{ body: 0, link: null, loose: 0 }], b: [{ body: 1, link: null, loose: 0 }], during: always, response: "passes", resists: (GRAVITY * 0.04) / 2, breaks: null }],
      start: [falls.rest, wall.rest].map((places, number) => ({ part: { body: number, link: null, loose: 0 }, places, speeds: new Float64Array(places.length), rest: null, memory: new Float64Array(0) })),
      interval: { start: 0, end: 0.2 },
    });
    const mean: number = Array.from({ length: 25 }, (_, point) => end[0].places[3 * point + 1]).reduce((sum, value) => sum + value, 0) / 25;
    // Each point counts alike here, and the corners weigh less, so the shape may add what the sheet bends.
    near(mean, -(GRAVITY / 2) * 0.2 ** 2 / 2, 0.005, "way of the sheet");
  });

  test("fluid lag reuses checked cell masses without rereading sheet areas", (): void => {
    for (const rows of [2, 4]) {
      const one = prepareLoose(createFindingReport("displacement"), {
        bodies: [body(0, {
          type: "sheet", id: "panel", ...grid(1, rows, (x, y) => [x, y, 0]), thickness: 0.01,
          density: 2, stretch: 100, shear: 50, bend: 0.001, face: 2, material: "linen", fixed: [],
        })],
        led: [], holds: [], contacts: [], changes: [], gravity: { x: 0, y: -GRAVITY, z: 0 },
        laws: [{
          type: "fluid", statement: 1, on: [0], during: always, size: null, surface: { type: "moves", move: stands },
          bounded: true, density: 1000, viscosity: 0.001, flow: { x: 0, y: 0, z: 0 },
        }],
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: always, start: "settled", most: 1e12,
      });
      const { sheet } = one.meshes!.sheets[0];
      let visits = 0;
      const measured = { ...sheet, get areas() {
        visits += sheet.areas.length;
        return sheet.areas;
      } };
      const result = readYield({ ...one, matters: [measured] }, 0);
      assert.ok(result.takes.every((value) => Math.abs(value - 0.005) < 1e-14));
      assert.ok(result.faces.every((value) => value === 0.5));
      assert.equal(visits, 0);
    }
  });

  test("a volume reads only the four boundary faces of its own tetrahedron", (): void => {
    for (const count of [2, 4]) {
      const one = prepareLoose(createFindingReport("volumes"), {
        bodies: Array.from({ length: count }, (_, k) => body(k, {
          type: "volume", id: "block", rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1),
          tetrahedra: Uint32Array.of(0, 1, 2, 3), density: 10, stiffness: 1000, contraction: 0,
          material: "linen", damping: 0, fixed: [],
        })),
        led: [], holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: -GRAVITY, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: always, start: "settled", most: 1e12,
      });
      assert.ok(one.meshes);
      let visits: number = 0;
      const facets = new Proxy(one.meshes.facets, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++visits;
          return Reflect.get(target, key, target);
        },
      });
      const meshes = { ...one.meshes, facets };
      const yields = one.matters.map((_, k) => readYield({ ...one, meshes }, k).faces);
      assert.ok(yields[0].every((value) => value > 0));
      for (const faces of yields) assert.deepEqual(faces, yields[0]);
      assert.ok(visits <= 12 * count, String(visits));
    }
  });

  test("a column that does not widen sinks by its own weight as an elastic one does", (): void => {
    const [high, stiffness, density]: readonly [number, number, number] = [0.2, 40_000, 1000];
    const layers: number = 4;
    const rest: number[] = [];
    for (let layer: number = 0; layer <= layers; ++layer) for (const [x, z] of [[0, 0], [0.1, 0], [0, 0.1], [0.1, 0.1]]) rest.push(x, (high * layer) / layers, z);
    const tetrahedra: number[] = [];
    // The six ways from one corner of a box to the opposite one along its edges.
    for (let layer: number = 0; layer < layers; ++layer)
      for (const [first, second] of [[1, 2], [1, 4], [2, 1], [2, 4], [4, 1], [4, 2]]) tetrahedra.push(4 * layer, 4 * layer + first, 4 * layer + first + second, 4 * layer + 7);
    const { end } = simulate({
      bodies: [body(0, {
        type: "volume", id: "foam", rest: Float64Array.from(rest), tetrahedra: Uint32Array.from(tetrahedra), density, stiffness, contraction: 0, material: "linen", damping: 0.95,
        fixed: [{ link: "root", points: Uint32Array.of(0, 1, 2, 3) }],
      })],
    });
    const top: number = [0, 1, 2, 3].reduce((sum, corner) => sum + end[0].places[3 * (4 * layers + corner) + 1] / 4, 0);
    near(top, high - (density * GRAVITY * high ** 2) / (2 * stiffness), 0.001, "height of the top");
  });

  test.each([0, 0.3, 0.5])("matter that is pulled along one line draws in across it by its stated share %s", (contraction): void => {
    // One tetrahedron strains evenly. No force acts on its two free points, so no stress but that along the
    // edge between the two held ones is left, whatever its shape is.
    const long: number = 1.1;
    const { end } = simulate({
      bodies: [body(0, {
        type: "volume", id: "block", rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0.5, 1, 0, 0.5, 0, 1), tetrahedra: Uint32Array.of(0, 1, 2, 3),
        density: 10, stiffness: 10_000, contraction, material: "linen", damping: 0.95,
        fixed: [{ link: "root", points: Uint32Array.of(0, 1), at: Float64Array.of(0, 0, 0, long, 0, 0) }],
      })],
      gravity: { x: 0, y: 0, z: 0 },
    });
    // The stress across, m s + (m / o) (l s² - 1 - o) l s with o = 1 - 2 n, is zero there. For a small pull it is s = 1 - n (l - 1).
    const open: number = 1 - 2 * contraction;
    const wide: number = Math.sqrt((1 + open - open / long) / long);
    const { places } = end[0];
    // The block may turn about the line of its pull.
    for (const point of [2, 3]) {
      near(places[3 * point], 0.5 * long, 0.001, "place along the pull");
      near(Math.hypot(places[3 * point + 1], places[3 * point + 2]), wide, 0.001, "distance from the line of the pull");
    }
  });

  test("reflecting and flipping a flat patch diagonal preserves total mass, resultant load, and equilibrated form", (): void => {
    function patch(flipDiag: boolean, reflectX: boolean) {
      const rest: number[] = [];
      for (let r: number = 0; r <= 2; ++r)
        for (let c: number = 0; c <= 2; ++c) {
          const x: number = (reflectX ? -1 : 1) * (0.05 * c - 0.05);
          rest.push(x, 0, 0.05 * r - 0.05);
        }
      const triangles: number[] = [];
      for (let r: number = 0; r < 2; ++r)
        for (let c: number = 0; c < 2; ++c) {
          const a: number = 3 * r + c;
          const b: number = a + 1;
          const d: number = a + 3;
          const e: number = a + 4;
          if (!flipDiag) {
            if (!reflectX) triangles.push(a, b, d, b, e, d);
            else triangles.push(a, d, b, b, d, e);
          } else {
            if (!reflectX) triangles.push(a, b, e, a, e, d);
            else triangles.push(a, e, b, a, d, e);
          }
        }
      const sheet: IAutoMovieRigLooseSheet = {
        type: "sheet",
        id: "patch",
        rest: Float64Array.from(rest),
        triangles: Uint32Array.from(triangles),
        thickness: 0.002,
        density: 0.3,
        stretch: 500,
        shear: 200,
        bend: 1e-4,
        damping: 0.6,
        material: "linen",
        fixed: [{ link: "root", points: Uint32Array.of(0, 2, 6, 8) }],
      };
      const props: IProps = {
        bodies: [body(0, sheet)], interval: { start: 0, end: 0.1 },
        led: [], holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: -GRAVITY, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, start: "settled", most: 1e12,
      };
      const report = createFindingReport("sheet");
      const { masses } = prepareLoose(report, props);
      assert.deepEqual(report.findings, []);
      const mass = 0.1 * 0.1 * sheet.density;
      const weight = mass * GRAVITY;
      near(masses.reduce((sum, share) => sum + share, 0), mass, 1e-15, "mass of the patch");
      const result = simulate(props);
      const borne = result.loads.filter(({ body }) => body === 0).reduce(
        (sum, { force }) => sum + force.coefficients[force.coefficients.length - 8]!, 0,
      );
      near(borne, -weight, 0.02 * weight, "load on the four corners");
      return result;
    }
    const base = patch(false, false);
    const flipped = patch(true, false);
    const reflected = patch(false, true);
    // Center vertex (4) sag matches within tolerance across both diagonal flip and X reflection.
    const yBase: number = base.end[0]!.places[3 * 4 + 1]!;
    const yFlip: number = flipped.end[0]!.places[3 * 4 + 1]!;
    const yRefl: number = reflected.end[0]!.places[3 * 4 + 1]!;
    assert.ok(yBase < -0.002 && yFlip < -0.002 && yRefl < -0.002, JSON.stringify({ yBase, yFlip, yRefl }));
    near(yFlip, yBase, 0.002, "diagonal flip center sag");
    near(yRefl, yBase, 0.001, "reflection center sag");
    for (let pt: number = 0; pt < 9; ++pt) {
      near(reflected.end[0]!.places[3 * pt]!, -base.end[0]!.places[3 * pt]!, 0.001, `reflected x at ${pt}`);
      near(reflected.end[0]!.places[3 * pt + 1]!, base.end[0]!.places[3 * pt + 1]!, 0.001, `reflected y at ${pt}`);
    }
  });
});
