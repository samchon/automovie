import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieGarmentCut, IAutoMovieGarmentTopology, IAutoMovieVector3 } from "@automovie/interface";

import type { IGarmentRing } from "./IGarmentRing";
import type { IGarmentStrip } from "./IGarmentStrip";
import { claimGarmentRings } from "./claimGarmentRings";
import { cutGarmentRing } from "./cutGarmentRing";
import { layGarmentRing } from "./layGarmentRing";
import { readGarmentStrip } from "./readGarmentStrip";
import { spanGarmentStrip } from "./spanGarmentStrip";

/**
 * Lay the pieces of a garment round the parts of its wearer that they name.
 *
 * A piece is told by where it stands flat: its plane says on which side of the part it lies, its
 * height says at which level. Pieces that go round one part come together at their seams. What joins two parts
 * stays open, for the stitches to draw together. A piece that names no part, or that lies
 * across the line of its part, keeps its flat start.
 *
 * The height of the flat cloth is counted along the surface, from the level at which the cloth is held. Only where
 * nothing round a part is held is it counted from the part's curve, about which the pieces are placed.
 *
 * @param rings Every part that the wearer states.
 * @param surfaces The wearer, then the garments below, the innermost first.
 * @param places World `XYZ` triples per draw vertex, the pieces flat. Moved in place.
 * @param shut Pairs of draw vertices at the closures that are shut.
 * @param held Draw vertices that the wearer holds at their level.
 * @param gap Metres that the cloth keeps from what lies below.
 * @returns Whether any piece was actually wrapped.
 * @param apart Metres between two cloths of the garment that lie on each other.
 */
export function wrapGarment(props: {
  topology: Pick<IAutoMovieGarmentTopology, "flat" | "indices" | "panels" | "seams" | "overlays">;
  placements: IAutoMovieGarmentCut["placements"];
  rings: ReadonlyMap<string, IGarmentRing>;
  surfaces: readonly { positions: ArrayLike<number>; indices: ArrayLike<number> }[];
  places: Float64Array;
  shut: readonly (readonly [number, number])[];
  held: ReadonlySet<number>;
  gap: number;
  apart: number;
}): boolean {
  const { topology, placements, rings, surfaces, places, shut, held, gap, apart } = props;
  const { flat, indices, panels } = topology;
  const names: string[] = [...new Set(Object.values(placements).flatMap(({ around }) => around === undefined ? [] : [around]))];
  if (!names.length) return false;
  let wrapped: boolean = false;
  const { ownerOf, beside } = claimGarmentRings(rings, names);
  const spots: IAutoMovieVector3[] = pointsOf(places);
  const bodies = surfaces.map(({ positions, indices: corners }) => {
    const points: IAutoMovieVector3[] = pointsOf(positions);
    return { places: points, corners, owners: points.map(ownerOf) };
  });
  const seams: (readonly [number, number])[] = [
    ...topology.seams.flatMap(({ a, b }) => a.map((draw, i): [number, number] => [draw, b[i]!])),
    ...(topology.overlays ?? []).flatMap(({ above, below }) => above.map((draw, i): [number, number] => [draw, below[i]!])),
    ...shut,
  ];
  for (const [owner, name] of names.entries()) {
    const ring: IGarmentRing = rings.get(name)!;
    const read = Object.entries(placements).flatMap(([id, { around, layer = 0 }]) => {
      if (around !== name) return [];
      const draws: number[] = [...flat.keys()].filter((i) => panels[i] === id);
      const faces: number[] = facesOf(id);
      if (!faces.length) return [];
      const [a, b, c] = faces.map((i) => spots[i]!) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
      const normal: IAutoMovieVector3 = V.normalize(V.cross(V.subtract(b, a), V.subtract(c, a)));
      const strip = readGarmentStrip(ring, spots, draws, normal);
      return strip ? [{ ...strip, id, layer, faces }] : [];
    });
    if (!read.length) continue;
    let [low, high] = [Infinity, -Infinity];
    // Only the material being wrapped round this part sets its sampling distance.
    let length: number = 0;
    let edges: number = 0;
    for (const { levels, faces } of read) {
      for (const level of levels.values()) [low, high] = [Math.min(low, level), Math.max(high, level)];
      edges += faces.length;
      for (let k: number = 0; k < faces.length; ++k) {
        const a = flat[faces[k]!]!;
        const b = flat[faces[k % 3 === 2 ? k - 2 : k + 1]!]!;
        length += AutoMovieGeometryMath.hypot(a.x - b.x, a.y - b.y);
      }
    }
    const edge: number = length / edges;
    const count: number = Math.max(1, Math.ceil((high - low) / Math.max(edge, ring.radius / SECTIONS)));
    const step: number = (high - low) / count;
    const strips: IGarmentStrip[] = read.map(({ faces, ...strip }) => ({
      ...strip,
      ...spanGarmentStrip(strip, faces, rowOf, count + 1),
    }));
    /** The section at a level, with its share of the way to the next. */
    function rowOf(level: number): number {
      const row: number = step > 0 ? Math.max(0, Math.min(count, (level - low) / step)) : 0;
      // A row of the cloth that lies in a section lies there as a whole, though each of its points is rounded.
      return Math.abs(row - Math.round(row)) < ROUNDING ? Math.round(row) : row;
    }
    const kept: number[] = read.flatMap(({ levels }) => [...levels].flatMap(([draw, level]) => held.has(draw) ? [level] : []));
    const laid = layGarmentRing({
      ring,
      seat: kept.length ? kept.reduce((sum, level) => sum + level, 0) / kept.length : 0,
      strips,
      sections: cutGarmentRing(
        ring,
        bodies.map(({ places: points, corners, owners }) => ({ places: points, faces: ownedFaces(corners, owners, owner) })),
        Array.from({ length: count + 1 }, (_, i) => low + i * step),
      ),
      low,
      step,
      seams,
      laps: readLaps(strips, shut),
      gap,
      apart,
    });
    const others: readonly IGarmentRing[] = beside[owner]!.map((i) => rings.get(names[i]!)!);
    for (const [draw, point] of laid) {
      const { x, y, z } = others.length ? keepBeside(point, ring, others, apart) : point;
      wrapped = true;
      places.set([x, y, z], 3 * draw);
    }
  }

  return wrapped;

  function facesOf(id: string): number[] {
    return indices.filter((_, k) => panels[indices[k - k % 3]!] === id);
  }
}

/** Least number of sections along a part for as far as it is thick. The source cuts a trunk so finely. */
const SECTIONS: number = 8;

/** Share of the way between two sections that is no more than rounding. Far above that of a place and far below any thread. */
const ROUNDING: number = 1e-9;

/** Halvings in which a place is brought to the border between two parts, to single precision. */
const HALVINGS: number = 24;

function pointsOf(positions: ArrayLike<number>): IAutoMovieVector3[] {
  return Array.from({ length: positions.length / 3 }, (_, i) =>
    ({ x: positions[3 * i]!, y: positions[3 * i + 1]!, z: positions[3 * i + 2]! }));
}

function ownedFaces(corners: ArrayLike<number>, owners: readonly number[], owner: number): number[] {
  const faces: number[] = [];
  for (let f: number = 0; f + 2 < corners.length; f += 3) {
    const [a, b, c] = [corners[f]!, corners[f + 1]!, corners[f + 2]!];
    if (owners[a] === owner && owners[b] === owner && owners[c] === owner) faces.push(a, b, c);
  }
  return faces;
}

/** Metres of cloth of each layer that lie past its closures. */
function readLaps(
  strips: readonly IGarmentStrip[],
  shut: readonly (readonly [number, number])[],
): Map<number, number> {
  const found: Map<number, number[]> = new Map();
  /** How far a piece goes on past a closure, to its nearer edge. */
  const past = ({ ways }: IGarmentStrip, draw: number): number => {
    const way: number = ways.get(draw)!;
    let [least, most] = [way, way];
    for (const other of ways.values()) [least, most] = [Math.min(least, other), Math.max(most, other)];
    return Math.min(way - least, most - way);
  };
  for (const [left, right] of shut) {
    const [a, b] = [left, right].map((draw) => strips.find(({ ways }) => ways.has(draw)));
    if (!a || !b || a.layer !== b.layer) continue;
    found.set(a.layer, [...found.get(a.layer) ?? [], past(a, left) + past(b, right)]);
  }
  return new Map([...found].map(([layer, all]) => [layer, all.reduce((sum, lap) => sum + lap, 0) / all.length]));
}

/**
 * Keep a place of one part on its own side of the border to the parts that share the wearer's surface with it.
 *
 * The cloths of two parts can both reach their border, so each keeps half the distance of two cloths from it.
 */
function keepBeside(
  point: IAutoMovieVector3,
  ring: IGarmentRing,
  others: readonly IGarmentRing[],
  apart: number,
): IAutoMovieVector3 {
  const own = (at: IAutoMovieVector3): boolean => {
    const mine = readShare(ring, at);
    return others.every((other) => {
      const theirs = readShare(other, at);
      // The difference of both shares is zero on the border and grows by the length of its slope for each metre from it.
      return theirs.share - mine.share >= apart / 2 * V.length(V.subtract(theirs.slope, mine.slope));
    });
  };
  if (own(point)) return point;
  const from: IAutoMovieVector3 = ring.frame(ring.nearest(point, true).level).origin;
  const way: IAutoMovieVector3 = V.subtract(point, from);
  let [near, far] = [0, 1];
  for (let i: number = 0; i < HALVINGS; ++i) {
    const middle: number = (near + far) / 2;
    if (own(V.addScaled(from, way, middle))) near = middle;
    else far = middle;
  }
  return V.addScaled(from, way, near);
}

/** Distance from the middle of a part as a share of its mean radius, and the way in which it grows most. */
function readShare(ring: IGarmentRing, at: IAutoMovieVector3): { share: number; slope: IAutoMovieVector3 } {
  const { distance, level } = ring.nearest(at, true);
  const out: IAutoMovieVector3 = V.subtract(at, ring.frame(level).origin);
  return { share: distance / ring.radius, slope: V.scale(out, distance > 0 ? 1 / (distance * ring.radius) : 0) };
}
