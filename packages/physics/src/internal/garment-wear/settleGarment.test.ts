import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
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
import { raiseObstacles } from "./raiseObstacles";
import { readGarmentNear } from "./readGarmentNear";
import { settleGarment } from "./settleGarment";
import { suspendGarment } from "./suspendGarment";
import { visitGarmentStrain } from "./visitGarmentStrain";

/** A knit without damping, so only the solve itself can bring it to rest. */
const knit: IAutoMovieGarmentFabric = {
  id: "knit", density: 0.2, thickness: 0.001, warp: 80, weft: 40, shear: 5, bending: 0.002, damping: 0,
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
 * Draw the seams of some pieces shut in a quarter of a second without a weight.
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
  const heads: number[] = flat.map((_: IAutoMovieVector2, row: number): number =>
    seams.find((group: readonly number[]): boolean => group.includes(row))?.[0] ?? row);
  const order: number[] = [...new Set(heads)];
  const sewn: IAutoMovieGarmentTopology = {
    flat, panels, indices, particles: heads.map((head: number): number => order.indexOf(head)),
    masses: order.map((): number => 0), seams: [], rims: [],
  };
  const pattern: IAutoMovieGarmentPattern = {
    panels: pieces.map(({ id }: IPiece) => ({ id, grain: { x: 0, y: 1 }, edges: [] })),
  };
  const open: IOpenGarment = openGarmentSeams(sewn, knit.density, pattern);
  const { value } = settleGarment(
    { name: "cloth", pattern }, open.topology, fabric,
    Float64Array.from(pieces.flatMap((piece: IPiece): number[] => piece.places.flat())),
    raiseObstacles(obstacles, knit.thickness), levels, open.stitches, { x: 0, y: 0, z: 0 }, 1 / 4, 1 / 2,
  );
  const strains: Record<string, number> = {};
  assert.ok(visitGarmentStrain(open.topology, pattern, value, (face: number, principal: number): void => {
    const id: string = panels[indices[3 * face]!]!;
    strains[id] = Math.max(strains[id] ?? 0, principal - 1);
  }));
  return { gap: measureGarmentOpening(open.topology, open.stitches, value)!.gap, strains, places: Array.from(value) };
}

test("every pair of copies meets where several pieces share one sewn corner", (): void => {
  const gaps: Record<number, number> = {};
  for (const count of [2, 3, 4, 5, 6]) {
    // Petals round one corner, each half as wide as its share of the turn, stand 5 mm out from it.
    const half: number = 0.05 * Math3.tan(Math.PI / (2 * count));
    const petals: IPiece[] = Array.from({ length: count }, (_: unknown, i: number): IPiece => {
      const turn: number = (2 * Math.PI * i) / count;
      const flat: IAutoMovieVector2[] = [{ x: 0, y: 0 }, { x: 0.05, y: -half }, { x: 0.05, y: half }];
      return {
        id: `petal-${i}`, flat, indices: [0, 1, 2],
        places: flat.map(({ x, y }: IAutoMovieVector2): [number, number, number] => [
          (x + 0.005) * Math3.cos(turn) - y * Math3.sin(turn), 0, (x + 0.005) * Math3.sin(turn) + y * Math3.cos(turn),
        ]),
      };
    });
    gaps[count] = draw(petals, [petals.map((_: IPiece, i: number): number => 3 * i)]).gap;
  }
  assert.ok(Object.values(gaps).every((gap: number): boolean => gap <= shut), JSON.stringify({ shut, gaps }));
});

test("a suspended seam closes past a round bar between its sides, and keeps its height where nothing is between them", (): void => {
  const radius: number = 0.02;
  const sides: number = 16;
  const positions: number[] = [-0.06, 0.06].flatMap((x: number): number[] =>
    Array.from({ length: sides }, (_: unknown, k: number): number[] => {
      const turn: number = (2 * Math.PI * k) / sides;
      return [x, radius * Math3.cos(turn), radius * Math3.sin(turn)];
    }).flat());
  const indices: number[] = Array.from({ length: sides }, (_: unknown, k: number): number[] => {
    const next: number = (k + 1) % sides;
    return [k, next, sides + k, sides + k, next, sides + next,
      ...(k > 0 && next > 0 ? [sides, sides + k, sides + next, 0, next, k] : [])];
  }).flat();
  const bar: IGarmentObstacle = { positions, indices, clearance: knit.thickness };
  const surface: IGarmentDistance = prepareGarmentDistance(bar, false);
  const seams: readonly (readonly number[])[] = [[0, 14], [1, 15]];
  function hang(height: number): IDrawn {
    const pieces: IPiece[] = [-1, 1].map((side: number): IPiece =>
      strip(side < 0 ? "back" : "front", 0.03, 0.06, 6, [-0.015, height, side * (radius + 0.003)]));
    const levels: IGarmentLevel[] = suspendGarment({
      seams: [{ id: "seam", a: [0, 1], b: [14, 15], notches: [null, null] }],
      particles: Array.from({ length: 28 }, (_: unknown, row: number): number => (row === 14 ? 0 : row === 15 ? 1 : row)),
    }, Float64Array.from(pieces.flatMap((piece: IPiece): number[] => piece.places.flat())), [[0, 14], [1, 15]],
    [surface], readGarmentNear(knit.thickness));
    return draw(pieces, seams, levels, [bar]);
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

test("a cloth that is held along one edge falls and hangs down its whole length", (): void => {
  const { flat, indices, places }: IPiece = strip("cloth", 0.05, 0.3, 12, [0, 0, 0]);
  const pattern: IAutoMovieGarmentPattern = { panels: [{ id: "cloth", grain: { x: 0, y: 1 }, edges: [] }] };
  const cloth: IAutoMovieGarmentTopology = {
    flat, indices, panels: flat.map((): string => "cloth"), particles: flat.map((_: IAutoMovieVector2, i: number): number => i),
    masses: flat.map((): number => knit.density * 0.05 * 0.3 / flat.length), seams: [], rims: [],
  };
  // It starts halfway between level and upright, so its free end goes down by the most of a third of its length.
  const start: Float64Array = Float64Array.from(places.flatMap(([x, y]): number[] => [x, -Math.SQRT1_2 * y, Math.SQRT1_2 * y]));
  const { value } = settleGarment(
    { name: "cloth", pattern }, cloth, knit, start, [], [0, 1].map((particle: number): IGarmentLevel => ({ particle, height: 0 })),
    [], { x: 0, y: -9.81, z: 0 }, 1 / 2, 1 / 2,
  );
  const lowest: number = Math.min(...[24, 25].map((row: number): number => value[3 * row + 1]!));
  // Its own weight stretches it by less than half a percent.
  assert.ok(lowest <= -0.3 * 0.99 && lowest >= -0.3 * 1.01, String(lowest));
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
