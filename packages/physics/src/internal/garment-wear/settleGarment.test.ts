import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieGarmentFabric, IAutoMovieGarmentPattern, IAutoMovieGarmentTopology, IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGarmentDistance } from "./IGarmentDistance";
import type { IGarmentLevel } from "./IGarmentLevel";
import type { IGarmentObstacle } from "./IGarmentObstacle";
import type { IOpenGarment } from "./IOpenGarment";
import { measureGarmentOpening } from "./measureGarmentOpening";
import { openGarmentSeams } from "./openGarmentSeams";
import { prepareGarmentDistance } from "./prepareGarmentDistance";
import { prepareGarmentPanels } from "./prepareGarmentPanels";
import { raiseObstacles } from "./raiseObstacles";
import { readGarmentNear } from "./readGarmentNear";
import { settleGarment } from "./settleGarment";
import { suspendGarment } from "./suspendGarment";
import { visitGarmentStrain } from "./visitGarmentStrain";
import { writeGarmentSheet } from "./writeGarmentSheet";

/** A knit without damping, so only the solve itself can bring it to rest. */
const knit: IAutoMovieGarmentFabric = {
  id: "knit", density: 0.2, thickness: 0.001, warp: 80, weft: 40, shear: 5, bending: 0.002, damping: 0, friction: 0.5,
};

/** The widest gap at which a seam still counts as closed. */
const shut: number = knit.thickness + 2 * readGarmentNear(knit.thickness);

/** A flat piece and where its corners stand in the world. */
interface IPiece {
  readonly id: string;
  readonly flat: readonly IAutoMovieVector2[];
  readonly indices: readonly number[];
  readonly places: readonly (readonly [number, number, number])[];
}

interface IDrawn {
  /** Widest gap between two copies of one sewn corner. */
  readonly gap: number;

  /** Largest extension of each piece. */
  readonly strains: Readonly<Record<string, number>>;

  /** Where the rows of all pieces are, three numbers each. */
  readonly places: readonly number[];
}

/** An upright strip whose lowest row stands at a height. */
function strip(id: string, wide: number, high: number, rows: number, [x, y, z]: readonly [number, number, number]): IPiece {
  const flat: IAutoMovieVector2[] = Array.from({ length: 2 * (rows + 1) }, (_: unknown, i: number): IAutoMovieVector2 => ({
    x: (i % 2) * wide, y: (Math.floor(i / 2) * high) / rows,
  }));
  return {
    id, flat,
    indices: Array.from({ length: rows }, (_: unknown, row: number): number[] =>
      [0, 1, 2, 1, 3, 2].map((corner: number): number => 2 * row + corner)).flat(),
    places: flat.map((at: IAutoMovieVector2): [number, number, number] => [x + at.x, y + at.y, z]),
  };
}

/**
 * Draw the seams of some pieces shut without a weight.
 *
 * @param seams Rows over all pieces that are one corner of the sewn cloth.
 */
function draw(
  pieces: readonly IPiece[],
  seams: readonly (readonly number[])[],
  levels: readonly IGarmentLevel[] = [],
  obstacles: readonly IGarmentObstacle[] = [],
  fabric: IAutoMovieGarmentFabric = knit,
): IDrawn {
  const flat: IAutoMovieVector2[] = pieces.flatMap((piece: IPiece): readonly IAutoMovieVector2[] => piece.flat);
  const panels: string[] = pieces.flatMap(({ id, flat }: IPiece): string[] => flat.map((): string => id));
  const indices: number[] = [];
  let first: number = 0;
  for (const piece of pieces) {
    indices.push(...piece.indices.map((row: number): number => first + row));
    first += piece.flat.length;
  }
  const heads: number[] = [];
  for (const seam of seams)
    for (const row of seam) heads[row] ??= seam[0]!;
  const order = new Map<number, number>();
  const particles = flat.map((_, row) => {
    const head = heads[row] ?? row;
    if (!order.has(head)) order.set(head, order.size);
    return order.get(head)!;
  });
  const sewn: IAutoMovieGarmentTopology = {
    flat, panels, indices, particles,
    masses: new Array<number>(order.size).fill(0), seams: [], rims: [],
  };
  const pattern: IAutoMovieGarmentPattern = {
    panels: pieces.map(({ id }: IPiece) => ({ id, grain: { x: 0, y: 1 }, edges: [] })),
  };
  const open: IOpenGarment = openGarmentSeams(sewn, knit.density, pattern);
  const { value } = settleGarment(
    { name: "cloth", pattern }, open.topology, fabric,
    Float64Array.from(pieces.flatMap((piece: IPiece): number[] => piece.places.flat())),
    raiseObstacles(obstacles, knit.thickness), levels, open.stitches, { x: 0, y: 0, z: 0 }, undefined, 1 / 2,
  );
  const strains: Record<string, number> = {};
  assert.ok(visitGarmentStrain(open.topology, prepareGarmentPanels(pattern), value, (face: number, principal: number): void => {
    const id: string = panels[indices[3 * face]!]!;
    strains[id] = Math.max(strains[id] ?? 0, principal - 1);
  }));
  return { gap: measureGarmentOpening(open.topology, open.stitches, value)!.gap, strains, places: Array.from(value) };
}

/** A bar along x with as many flat sides, whose edges stand at the radius. */
function bar(radius: number, sides: number, half: number): IGarmentObstacle {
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
  return { positions, indices, clearance: knit.thickness };
}

test("a piece transfers zero friction without changing its base fabric", () => {
  const piece = strip("front", 1, 1, 1, [0, 0, 0]);
  const pattern = { panels: [{ id: piece.id, edges: [], grain: { x: 0, y: 1 }, fabric: { ...knit, friction: 0 } }] };
  const topology: IAutoMovieGarmentTopology = {
    flat: piece.flat, panels: piece.flat.map(() => piece.id), indices: piece.indices,
    particles: [0, 1, 2, 3], masses: [1, 1, 1, 1], seams: [], rims: [],
  };
  const sheet = writeGarmentSheet({ pattern }, topology, knit, piece.places.flat(), "cloth", undefined, []);
  assert.equal(sheet.panels?.[0]?.friction, 0);
  assert.equal(knit.friction, 0.5);
});

test("a welded particle keeps its mean and its pieces read the grain only once each", (): void => {
  const piece = strip("front", 1, 1, 1, [0, 0, 0]);
  const reads = [0, 0];
  const pattern = {
    panels: ["front", "back"].map((id, side) => ({
      id, edges: [],
      get grain(): IAutoMovieVector2 {
        ++reads[side]!;
        return side ? { x: 3, y: 4 } : { x: 0, y: 2 };
      },
    })),
  };
  const topology: IAutoMovieGarmentTopology = {
    flat: [...piece.flat, ...piece.flat],
    panels: pattern.panels.flatMap(({ id }) => piece.flat.map(() => id)),
    indices: [...piece.indices, ...piece.indices.map((i) => i + 4)],
    particles: [2, 0, 3, 1, 2, 4, 3, 5], masses: Array(6).fill(1), seams: [], rims: [],
  };
  const positions = Float64Array.from({ length: 18 }, (_, i) => i / 7);
  const drawn = topology.particles.flatMap((p) => [...positions.subarray(3 * p, 3 * p + 3)]);
  const sheet = writeGarmentSheet({ pattern }, topology, knit, drawn, "cloth", topology.masses.map((_, i) => i), []);
  assert.deepEqual(reads, [1, 1]);
  assert.deepEqual(sheet.rest, positions);
  assert.deepEqual(sheet.thread, Float64Array.of(0, 1, 0, 0, 1, 0, 0.6, 0.8, 0, 0.6, 0.8, 0));
  assert.deepEqual(writeGarmentSheet({ pattern }, topology, knit, positions, "cloth", undefined, []), sheet);
  drawn[0]! += 2;
  const apart = writeGarmentSheet({ pattern }, topology, knit, drawn, "cloth", topology.masses.map((_, i) => i), []);
  assert.equal(apart.rest[6], (drawn[0]! + drawn[12]!) / 2);
  // Three equal shares need not sum back to the stored coordinate.
  const three = { ...topology, particles: [2, 0, 3, 1, 2, 4, 3, 2] };
  positions[6] = 0.007;
  const shared = writeGarmentSheet({ pattern }, three, knit, positions, "cloth", undefined, []);
  assert.equal(shared.rest[6], 0.007 / 3 + 0.007 / 3 + 0.007 / 3);
  assert.notEqual(shared.rest[6], positions[6]);
});

test("a timed fall reports motion both at the change of mass and at the end", (): void => {
  const { flat, indices, places } = strip("cloth", 0.05, 0.05, 1, [0, 0, 0]);
  const pattern = { panels: [{ id: "cloth", grain: { x: 0, y: 1 }, edges: [] }] };
  const topology = {
    flat, indices, panels: flat.map(() => "cloth"), particles: [0, 1, 2, 3],
    masses: flat.map(() => knit.density * 0.05 * 0.05 / 4), seams: [], rims: [],
  };
  const fall = (extension: number): ReturnType<typeof settleGarment> => settleGarment(
    { name: "cloth", pattern }, topology, knit, Float64Array.from(places.flat()),
    [], [], [], { x: 0, y: -9.81, z: 0 }, 1 / 60, extension,
  );
  // A small extension keeps the original mass for the full frame (1/60 s).
  // A larger extension splits the frame into `falls` at true mass followed by `1/60 - falls` at scaled mass.
  const single = fall(0.001);
  const split = fall(0.5);
  assert.ok(!single.success && !split.success);
  assert.deepEqual(single.errors.map(({ kind }) => kind), ["undecided"]);
  assert.deepEqual(split.errors.map(({ kind }) => kind), ["undecided", "undecided"]);
  const singleSpeed = single.errors[0]!.value as number;
  const splitFirstSpeed = split.errors[0]!.value as number;
  assert.ok(Math.abs(singleSpeed - 9.81 / 60) <= 1e-12, `single=${singleSpeed}`);
  assert.ok(splitFirstSpeed > 0 && splitFirstSpeed < singleSpeed, `split=${splitFirstSpeed} vs single=${singleSpeed}`);
  assert.ok(Math.abs(splitFirstSpeed / 9.81 - (0.0133827257)) <= 1e-4, `falls=${splitFirstSpeed / 9.81}`);
});

test("every pair of copies meets where several pieces share one sewn corner", (): void => {
  const gaps: Record<number, number> = {};
  for (const count of [2, 3, 4, 5, 6]) {
    // Petals round one corner, each half as wide as its share of the turn, stand 5 mm out from it.
    const half: number = 0.05 * AutoMovieGeometryMath.tan(Math.PI / (2 * count));
    const petals: IPiece[] = Array.from({ length: count }, (_: unknown, i: number): IPiece => {
      const turn: number = (2 * Math.PI * i) / count;
      const flat: IAutoMovieVector2[] = [{ x: 0, y: 0 }, { x: 0.05, y: -half }, { x: 0.05, y: half }];
      return {
        id: `petal-${i}`, flat, indices: [0, 1, 2],
        places: flat.map(({ x, y }: IAutoMovieVector2): [number, number, number] => [
          (x + 0.005) * AutoMovieGeometryMath.cos(turn) - y * AutoMovieGeometryMath.sin(turn), 0, (x + 0.005) * AutoMovieGeometryMath.sin(turn) + y * AutoMovieGeometryMath.cos(turn),
        ]),
      };
    });
    gaps[count] = draw(petals, [petals.map((_: IPiece, i: number): number => 3 * i)]).gap;
  }
  assert.ok(Object.values(gaps).every((gap: number): boolean => gap <= shut), JSON.stringify({ shut, gaps }));
});

test("a suspended seam closes past a round bar between its sides, and keeps its height where nothing is between them", (): void => {
  const radius: number = 0.02;
  const between: IGarmentObstacle = bar(radius, 16, 0.06);
  const surface: IGarmentDistance = prepareGarmentDistance(between, false);
  const seams: readonly (readonly number[])[] = [[0, 14], [1, 15]];
  function hang(height: number): IDrawn {
    const pieces: IPiece[] = [-1, 1].map((side: number): IPiece =>
      strip(side < 0 ? "back" : "front", 0.03, 0.06, 6, [-0.015, height, side * (radius + 0.003)]));
    const levels: IGarmentLevel[] = suspendGarment({
      seams: [{ id: "seam", a: [0, 1], b: [14, 15], notches: [null, null] }],
      particles: Array.from({ length: 28 }, (_: unknown, row: number): number => (row === 14 ? 0 : row === 15 ? 1 : row)),
    }, Float64Array.from(pieces.flatMap((piece: IPiece): number[] => piece.places.flat())), [[0, 14], [1, 15]],
    [surface], readGarmentNear(knit.thickness));
    return draw(pieces, seams, levels, [between]);
  }
  // The bar's middle is at 0, so the first one starts above its lower rim by three quarters of its radius.
  const read = { past: hang(-radius / 4), below: hang(-1.5 * radius) };
  const told: string = JSON.stringify({ shut, radius, ...read });
  assert.ok(read.past.gap <= shut && read.below.gap <= shut, told);
  // It passes the bar on the nearer side. The seam that can close at its height stays there.
  assert.ok(read.past.places[1]! < -radius, told);
  for (const row of [0, 1, 14, 15])
    assert.ok(Math.abs(read.below.places[3 * row + 1]! + 1.5 * radius) <= readGarmentNear(knit.thickness), told);
});

test.each([[2, knit], [8, knit], [8, { ...knit, warp: 600, weft: 400 }]] as const)("two strips of %i rows drawn a tenth beyond their length share the strain evenly", (rows, fabric): void => {
  const pieces: readonly IPiece[] = [strip("low", 0.025, 0.2, rows, [0, 0, 0]), strip("high", 0.025, 0.2, rows, [0, 0.24, 0])];
  const last: number = 2 * rows;
  const levels: IGarmentLevel[] = [0, 1].flatMap((corner: number): IGarmentLevel[] => [
    { particle: corner, height: 0 }, { particle: 2 * last + 2 + corner, height: 0.44 },
  ]);
  const { gap, strains } = draw(pieces, [0, 1].map((corner: number): number[] => [last + corner, last + 2 + corner]), levels, [], fabric);
  const told: string = JSON.stringify({ gap, strains });
  assert.ok(gap <= shut, told);
  // Two lengths of 0.2 m span 0.44 m, and the tension is the same in every row. Both ends of a row are known to within
  // the tolerance.
  const most: number = (2 * readGarmentNear(fabric.thickness)) / (0.2 / rows);
  for (const strain of Object.values(strains)) assert.ok(Math.abs(strain - 0.1) <= most, told);
});

test("a tube that is a tenth too narrow lies on the bar in it and is drawn alike all round", (): void => {
  const sides: number = 24;
  const radius: number = 0.1;
  const rows: number = 4;
  /** The way round the bar in the middle of the cloth that touches it. */
  const round: number = 2 * sides * (radius * AutoMovieGeometryMath.cos(Math.PI / sides) + knit.thickness) * AutoMovieGeometryMath.tan(Math.PI / sides);
  const wide: number = round / 1.1 / sides;
  const flat: IAutoMovieVector2[] = Array.from({ length: (sides + 1) * rows }, (_: unknown, i: number): IAutoMovieVector2 => ({
    x: (i % (sides + 1)) * wide, y: Math.floor(i / (sides + 1)) * wide,
  }));
  const tube: IPiece = {
    id: "tube", flat,
    indices: Array.from({ length: (rows - 1) * sides }, (_: unknown, i: number): number[] => {
      const first: number = i + Math.floor(i / sides);
      return [first, first + 1, first + sides + 1, first + 1, first + sides + 2, first + sides + 1];
    }).flat(),
    // It begins too wide, and its columns crowd on one side.
    places: flat.map(({ y }: IAutoMovieVector2, i: number): [number, number, number] => {
      const even: number = (2 * Math.PI * (i % (sides + 1))) / sides;
      const turn: number = even + 0.2 * AutoMovieGeometryMath.sin(even);
      return [y, 1.05 * radius * AutoMovieGeometryMath.cos(turn), 1.05 * radius * AutoMovieGeometryMath.sin(turn)];
    }),
  };
  const seams: number[][] = Array.from({ length: rows }, (_: unknown, row: number): number[] => [row * (sides + 1), row * (sides + 1) + sides]);
  const { gap, places } = draw([tube], seams, [], [bar(radius, sides, 0.2)]);
  assert.ok(gap <= shut, String(gap));
  const strains: number[] = Array.from({ length: rows * sides }, (_: unknown, i: number): number => {
    const at: number = 3 * (i + Math.floor(i / sides));
    const [y, z]: [number, number] = [places[at + 4]! - places[at + 1]!, places[at + 5]! - places[at + 2]!];
    return Math.sqrt(y * y + z * z) / wide - 1;
  });
  const most: number = (2 * readGarmentNear(knit.thickness)) / wide;
  assert.ok(strains.every((strain: number): boolean => Math.abs(strain - 0.1) <= most), JSON.stringify({ most, strains }));
});

test.each([0.3, 0.6])("a cloth of %d metres that is held along one edge falls and hangs down its whole length", (long): void => {
  const { flat, indices, places }: IPiece = strip("cloth", 0.05, long, 12, [0, 0, 0]);
  const pattern: IAutoMovieGarmentPattern = { panels: [{ id: "cloth", grain: { x: 0, y: 1 }, edges: [] }] };
  const cloth: IAutoMovieGarmentTopology = {
    flat, indices, panels: flat.map((): string => "cloth"), particles: flat.map((_: IAutoMovieVector2, i: number): number => i),
    masses: flat.map((): number => knit.density * 0.05 * long / flat.length), seams: [], rims: [],
  };
  // It starts halfway between level and upright, so its free end goes down by the most of a third of its length.
  const start: Float64Array = Float64Array.from(places.flatMap(([x, y]): number[] => [x, -Math.SQRT1_2 * y, Math.SQRT1_2 * y]));
  const { value } = settleGarment(
    { name: "cloth", pattern }, cloth, knit, start, [], [0, 1].map((particle: number): IGarmentLevel => ({ particle, height: 0 })),
    [], { x: 0, y: -9.81, z: 0 }, undefined, 1 / 2,
  );
  const lowest: number = Math.min(...[24, 25].map((row: number): number => value[3 * row + 1]!));
  // Its own weight stretches it by less than a percent.
  assert.ok(lowest <= -long * 0.99 && lowest >= -long * 1.01, String(lowest));
});

test("a cloth over a bar is drawn alike whether or not a tie joins two of its points that lie together already", (): void => {
  const interlock: IAutoMovieGarmentFabric = {
    id: "interlock", density: 0.187, thickness: 0.0008, warp: 400, weft: 220, shear: 40, bending: 0.00002, damping: 0.02, friction: 0.5,
  };
  const [columns, rows, cell, radius]: [number, number, number, number] = [4, 12, 0.05, 0.02 + interlock.thickness];
  const flat: IAutoMovieVector2[] = Array.from({ length: (columns + 1) * (rows + 1) }, (_: unknown, i: number): IAutoMovieVector2 => ({
    x: (i % (columns + 1)) * cell, y: Math.floor(i / (columns + 1)) * cell,
  }));
  // The middle of the lowest row is there twice, once for the faces on each side of it.
  const [lower, copy]: [number, number] = [columns / 2, flat.length];
  flat.push(flat[lower]!);
  const indices: number[] = Array.from({ length: columns * rows }, (_: unknown, i: number): number[] => {
    const first: number = i + Math.floor(i / columns);
    return [first, first + 1, first + columns + 1, first + 1, first + columns + 2, first + columns + 1]
      .map((row: number): number => (row === lower && i % columns === lower ? copy : row));
  }).flat();
  const pattern: IAutoMovieGarmentPattern = { panels: [{ id: "cloth", grain: { x: 0, y: 1 }, edges: [] }] };
  const cloth: IAutoMovieGarmentTopology = {
    flat, indices, panels: flat.map((): string => "cloth"), particles: flat.map((_: IAutoMovieVector2, i: number): number => i),
    masses: flat.map((): number => (interlock.density * columns * rows * cell * cell) / flat.length), seams: [], rims: [],
  };
  const quarter: number = (Math.PI * radius) / 2;
  const start: Float64Array = Float64Array.from(flat.flatMap(({ x, y }: IAutoMovieVector2): number[] => {
    const along: number = y - (rows * cell) / 2;
    const [side, over]: [number, number] = [Math.sign(along), Math.abs(along) - quarter];
    const turn: number = along / radius;
    return over > 0 ? [x, -over, side * radius] : [x, radius * AutoMovieGeometryMath.cos(turn), radius * AutoMovieGeometryMath.sin(turn)];
  }));
  // Nothing rubs, so the middle row is kept on the crest.
  const levels: IGarmentLevel[] = Array.from({ length: columns + 1 }, (_: unknown, column: number): IGarmentLevel => ({
    particle: (rows / 2) * (columns + 1) + column, height: 0, up: { x: 0, y: 0, z: 1 },
  }));
  const [free, tied]: number[] = [[], [[lower, copy] as const]].map((ties): number => {
    const { value } = settleGarment(
      { name: "cloth", pattern }, cloth, interlock, start,
      raiseObstacles([{ ...bar(0.02, 16, 0.4), clearance: interlock.thickness }], interlock.thickness), levels, ties,
      { x: 0, y: -9.81, z: 0 }, undefined, 1 / 2,
    );
    let most: number = 0;
    assert.ok(visitGarmentStrain(cloth, prepareGarmentPanels(pattern), value, (_: number, principal: number): void => {
      most = Math.max(most, principal - 1);
    }));
    return most;
  });
  assert.ok(Math.abs(free! - tied!) <= 0.005, `${free} without a tie against ${tied}`);
});

test("a rest is sought once, whether it is found or the cloth runs off", (): void => {
  const limp: IAutoMovieGarmentFabric = { ...knit, warp: 400, weft: 220, shear: 40, bending: 0.00002 };
  const [rows, cell, radius]: [number, number, number] = [24, 0.02, 0.04 + knit.thickness];
  const { flat, indices }: IPiece = strip("cloth", 0.025, rows * cell, rows, [0, 0, 0]);
  const pattern: IAutoMovieGarmentPattern = { panels: [{ id: "cloth", grain: { x: 0, y: 1 }, edges: [] }] };
  const cloth: IAutoMovieGarmentTopology = {
    flat, indices, panels: flat.map((): string => "cloth"), particles: flat.map((_: IAutoMovieVector2, i: number): number => i),
    masses: flat.map((): number => (knit.density * 0.025 * rows * cell) / flat.length), seams: [], rims: [],
  };
  const quarter: number = (Math.PI * radius) / 2;
  // A strip stays while its sides pull no more unlike than e to half of pi, its friction of a half around half a bar. That
  // is 4.8. The second one hangs down by 0.02 m on one side and by 0.34 m on the other.
  const [stays, runs] = [rows / 2, 4].map((crest: number) => {
    const start: Float64Array = Float64Array.from(flat.flatMap(({ x, y }: IAutoMovieVector2): number[] => {
      const along: number = y - crest * cell;
      const over: number = Math.abs(along) - quarter;
      const turn: number = along / radius;
      return over > 0 ? [x, -over, Math.sign(along) * radius] : [x, radius * AutoMovieGeometryMath.cos(turn), radius * AutoMovieGeometryMath.sin(turn)];
    }));
    let asked: number = 0;
    const solids = raiseObstacles([bar(0.04, 16, 0.2)], knit.thickness).map((solid) => ({
      ...solid, get clearance(): number | undefined { ++asked; return solid.clearance; },
    }));
    const { rests } = settleGarment(
      { name: "cloth", pattern }, cloth, limp, start, solids, [], [], { x: 0, y: -9.81, z: 0 }, undefined, 1 / 2,
    );
    return { rests, asked };
  });
  assert.deepEqual([stays!.rests, runs!.rests], [true, false]);
  assert.equal(runs!.asked, stays!.asked);
});

test("a strip settles the same alone and beside one of another size", (): void => {
  /** Two halves between levels that are a fifth of a half too far apart for them. */
  function pair(id: string, half: number, rows: number, x: number): readonly IPiece[] {
    return [
      strip(`${id}-low`, 0.025, half, rows, [x, 0, 0]),
      strip(`${id}-high`, 0.025, half, rows, [x, 1.2 * half, 0]),
    ];
  }
  function stretch(pairs: readonly (readonly IPiece[])[]): Readonly<Record<string, number>> {
    const pieces: readonly IPiece[] = pairs.flat();
    const starts: number[] = pieces.map((_: IPiece, i: number): number =>
      pieces.slice(0, i).reduce((sum: number, { flat }: IPiece): number => sum + flat.length, 0));
    const seams: number[][] = [];
    const levels: IGarmentLevel[] = [];
    for (let i: number = 0; i < pieces.length; i += 2) {
      const [low, high]: readonly [IPiece, IPiece] = [pieces[i]!, pieces[i + 1]!];
      const last: number = low.flat.length - 2;
      for (const corner of [0, 1]) {
        seams.push([starts[i]! + last + corner, starts[i + 1]! + corner]);
        levels.push(
          { particle: starts[i]! + corner, height: low.places[corner]![1] },
          { particle: starts[i + 1]! + last + corner, height: high.places[last + corner]![1] },
        );
      }
    }
    return draw(pieces, seams, levels).strains;
  }
  const short: readonly IPiece[] = pair("short", 0.05, 2, 0);
  const long: readonly IPiece[] = pair("long", 0.2, 8, 1);
  const alone: Readonly<Record<string, number>> = { ...stretch([short]), ...stretch([long]) };
  const both: Readonly<Record<string, number>> = stretch([short, long]);
  assert.equal(Object.keys(alone).length, 4);
  // Every row is 25 mm high and gives a tenth, whatever lies beside it. Both of its ends are known to within the tolerance.
  const most: number = (2 * readGarmentNear(knit.thickness)) / 0.025;
  for (const [id, strain] of [...Object.entries(alone), ...Object.entries(both)])
    assert.ok(Math.abs(strain - 0.1) <= most, `${id}: ${JSON.stringify({ alone, both })}`);
});
