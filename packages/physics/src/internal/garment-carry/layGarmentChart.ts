import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryResultOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieVector2,
} from "@automovie/interface";

const { orient2d } = AutoMovieGeometryBinary64Operations;
const { cross, dot, sub } = AutoMovieGeometrySolidVector;

const ORIGIN: IAutoMovieVector2 = { x: 0, y: 0 };

/**
 * Check the flat pattern of a cloth before anything is drawn over it.
 *
 * Triangles that share a side at the same flat places belong to one piece, unless their names differ, and lie on both
 * sides of it. Those that are turned over against most of their piece are told, or the clockwise ones where both are as
 * many. A piece has no side that has to face up, so one that is mirrored as a whole stays valid.
 *
 * A triangle whose area is zero or out of range is laid on one point. The sheet tells it then, and neither the sheet
 * nor a stretch limit counts it.
 *
 * @param rest Particles of the worn cloth.
 * @param indices Particle triples of its faces.
 * @param places Place of each corner of each face on the pattern.
 * @param charts Name of the pattern piece of each face. Faces of different names are never one piece, even at the same
 *   places. If their number is wrong, that is told and the places alone decide.
 * @returns The places that count, whether they are the stated ones, the piece of each corner as far as it is named, and
 *   what is wrong with the names and the turning of the faces. If the number of places is wrong, each triangle lies as
 *   its rest places give it, in axes and a piece of its own.
 */
export function layGarmentChart(
  rest: ArrayLike<number>,
  indices: ArrayLike<number>,
  places: readonly IAutoMovieVector2[],
  charts?: readonly string[],
): {
  readonly stated: boolean;
  readonly flat: readonly IAutoMovieVector2[];
  readonly piece: ((corner: number) => string) | undefined;
  readonly identifiers: readonly IAutoMovieGeometryError[];
  readonly reversals: readonly IAutoMovieGeometryError[];
} {
  const count: number = indices.length / 3;
  const names: readonly string[] | undefined = charts?.length === count ? charts : undefined;
  const unnamed: readonly IAutoMovieGeometryError[] = charts === undefined || names ? [] :
    AutoMovieGeometryResultOperations.refuseGeometry(
      "mesh",
      `The cloth names pattern pieces for ${charts.length} of its ${count} triangles.`,
      { path: "cloth.charts", value: charts.length, expected: `${count} names, one for each triangle` },
    ).errors;
  if (places.length !== indices.length) {
    const flat: IAutoMovieVector2[] = [];
    for (let i: number = 0; i < indices.length; i += 3)
      flat.push(...layTriangle(rest, indices[i]!, indices[i + 1]!, indices[i + 2]!));
    return {
      stated: false, flat, piece: (corner) => String(Math.floor(corner / 3)),
      identifiers: unnamed, reversals: [],
    };
  }
  const turns: Int8Array = new Int8Array(count);
  let flat: IAutoMovieVector2[] | undefined;
  for (let face: number = 0; face < turns.length; ++face) {
    const at: number = 3 * face;
    turns[face] = turnOf(places[at]!, places[at + 1]!, places[at + 2]!);
    if (turns[face] === 0) (flat ??= places.slice()).fill(ORIGIN, at, at + 3);
  }
  const reversed: readonly number[] = listReversed(indices, places, turns, names);
  return {
    stated: true,
    flat: flat ?? places,
    piece: names && ((corner) => names[Math.floor(corner / 3)]!),
    identifiers: unnamed,
    reversals: reversed.length === 0 ? [] : AutoMovieGeometryResultOperations.refuseGeometry(
      "mesh",
      `Triangles ${reversed.join(", ")} of the cloth lie reversed on its flat pattern, against the rest of their piece.`,
      {
        path: "cloth",
        value: reversed,
        expected: "triangles that all turn the same way within a piece",
        fix: "Keep each corner on its side of the triangle. Name the pieces that are only sewn together, or lay them apart from each other.",
      },
    ).errors,
  };
}

/** Which way a triangle turns, and 0 where the sheet cannot measure its area. */
function turnOf(a: IAutoMovieVector2, b: IAutoMovieVector2, c: IAutoMovieVector2): number {
  const twice: number = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  // The sheet takes the area as the root of this square.
  const square: number = twice * twice;
  if (!(square > 0 && square < Infinity)) return 0;
  return Math.sign(orient2d(a.x, a.y, b.x, b.y, c.x, c.y));
}

/**
 * List the faces that lie over their piece instead of beside it.
 *
 * Two faces at one side lie beside each other if they turn alike and name its ends in opposite order, or neither.
 * Even equal signs can conceal a fold when the two faces name their shared edge in the same order.
 */
function listReversed(
  indices: ArrayLike<number>,
  places: readonly IAutoMovieVector2[],
  turns: Int8Array,
  names: readonly string[] | undefined,
): readonly number[] {
  if (turns.length < 2) return [];
  let stride: number = 0;
  for (let i: number = 0; i < indices.length; ++i) stride = Math.max(stride, indices[i]! + 1);
  /** The corners at both ends of each side, once for each pair of flat places that it has. */
  const sides: Map<number, (readonly [low: number, high: number, forward: boolean])[]> = new Map();
  /** The faces beside each one, with -1 for one that names the corners of the surface the other way around. */
  const beside: (readonly [face: number, winding: number])[][] = Array.from(turns, () => []);
  for (let i: number = 0; i < indices.length; ++i) {
    const face: number = Math.floor(i / 3);
    if (turns[face] === 0) continue;
    const next: number = 3 * face + (i + 1) % 3;
    const forward: boolean = indices[i]! < indices[next]!;
    const [low, high]: readonly [number, number] = forward ? [i, next] : [next, i];
    const key: number = indices[low]! * stride + indices[high]!;
    const met = sides.get(key);
    const same = met?.find(([from, to]) => names?.[Math.floor(from / 3)] === names?.[face] &&
      agree(places[from]!, places[low]!) && agree(places[to]!, places[high]!));
    if (same) {
      const other: number = Math.floor(same[0] / 3);
      const winding: number = same[2] === forward ? -1 : 1;
      beside[other]!.push([face, winding]);
      beside[face]!.push([other, winding]);
    } else if (met) met.push([low, high, forward]);
    else sides.set(key, [[low, high, forward]]);
  }
  const reversed: number[] = [];
  /** How each face turns if its corners are named in the order of the first one of its piece. */
  const sense: Int8Array = new Int8Array(turns.length);
  for (let first: number = 0; first < turns.length; ++first) {
    if (turns[first] === 0 || sense[first] !== 0) continue;
    sense[first] = turns[first]!;
    const piece: number[] = [first];
    let sum: number = 0;
    // The piece grows while it is walked over.
    for (const face of piece) {
      sum += sense[face]!;
      for (const [other, winding] of beside[face]!) {
        if (sense[other] !== 0) continue;
        sense[other] = turns[other]! * winding * turns[face]! * sense[face]!;
        piece.push(other);
      }
    }
    for (const face of piece) if (sense[face] !== (sum < 0 ? -1 : 1)) reversed.push(face);
  }
  return reversed.sort((a, b) => a - b);
}

function agree(a: IAutoMovieVector2, b: IAutoMovieVector2): boolean {
  return a.x === b.x && a.y === b.y;
}

/** Lay a triangle in a plane as its places in space give it, with its first side along `x`. */
function layTriangle(
  rest: ArrayLike<number>, a: number, b: number, c: number,
): readonly [IAutoMovieVector2, IAutoMovieVector2, IAutoMovieVector2] {
  const [from, to, across]: readonly AutoMovieVector3Tuple[] = [a, b, c].map(
    (point): AutoMovieVector3Tuple => [rest[3 * point]!, rest[3 * point + 1]!, rest[3 * point + 2]!],
  );
  const side: AutoMovieVector3Tuple = sub(to!, from!);
  const other: AutoMovieVector3Tuple = sub(across!, from!);
  const length: number = Math.sqrt(dot(side, side));
  if (length === 0) return [ORIGIN, ORIGIN, ORIGIN];
  const normal: AutoMovieVector3Tuple = cross(side, other);
  return [ORIGIN, { x: length, y: 0 }, { x: dot(side, other) / length, y: Math.sqrt(dot(normal, normal)) / length }];
}
