import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseStrip } from "./ILooseStrip";
import type { IMeshDivision } from "./IMeshDivision";
import { keyOfFace } from "./keyOfFace";
import { listFaces } from "./listFaces";
import { prepareStrip } from "./prepareStrip";

/** Origins that a point can keep. */
const ORIGINS: number = 3;

/** Seconds between two openings of a volume, whose many faces would each be a second of its own. One picture. */
const PICTURE: number = 1 / 60;

/** Share of such a time that is rounding. */
const SAME: number = 1 / 1_024;

/**
 * Lay the surface that a line sweeps into a mesh, whatever its cells are.
 *
 * Each point lies on one side of the surface or on it. A line of a cell from one side to the other gets
 * a point where it goes through, and what a cell of the one side and a cell of the other then share is
 * laid in as a side. So a cord parts at points, a sheet along sides and a volume at faces.
 *
 * Only cells that the surface itself goes through are divided. Where it ends inside of one, the cut goes up
 * to the last whole side, and where the line has a corner inside of one, it is straight in there. A point whose origins
 * would be too many is taken at the nearer end of its line.
 *
 * Each side parts when the line has passed all of it. Those of a volume wait for the next picture.
 *
 * @returns How many sides were laid, 0 where the surface goes past the mesh.
 */
export function sweepStrip(
  division: IMeshDivision,
  cut: Pick<AutoMoviePhysicsLooseSimulation.ICut, "path" | "seconds" | "statement"> & { readonly into: IAutoMovieVector3 },
): number {
  const { width, places, cells, countOrigins, splitLine, lay } = division;
  const strip: ILooseStrip | null = prepareStrip(cut, places);
  if (!strip) return 0;
  function placeOf(point: number): readonly number[] {
    return [places[3 * point], places[3 * point + 1], places[3 * point + 2]];
  }
  function middleOf(corners: readonly number[]): readonly number[] {
    return [0, 1, 2].map(
      (axis) =>
        corners.reduce((sum, corner) => sum + places[3 * corner + axis], 0) / corners.length,
    );
  }
  const signs: number[] = Array.from(
    { length: places.length / 3 },
    (_, point) => strip.sideOf(placeOf(point)),
  );

  /** The lines of the cells that the surface goes through, with their share. */
  const crossed: Map<number, ICrossed> = new Map();
  const beside: Map<number, ILooseStrip.ICrossing | null> = new Map();
  for (const corners of cells) {
    const own: ICrossed[] = [];
    let passes: boolean = false;
    for (const a of corners)
      for (const b of corners) {
        // Each line once, and in all its cells in one direction.
        if (a >= b || signs[a] * signs[b] >= 0) continue;
        const key: number = keyOfFace([a, b], signs.length);
        let crossing = beside.get(key);
        if (crossing === undefined) {
          crossing = strip.cross(placeOf(a), placeOf(b));
          beside.set(key, crossing);
        }
        // Behind the end of a kinked line two points may lie on both sides with nothing between them.
        if (!crossing) continue;
        own.push({ key, a, b, share: crossing.share });
        passes ||= crossing.real;
      }
    if (passes) for (const one of own) crossed.set(one.key, one);
  }
  for (const { a, b, share } of crossed.values()) {
    if (signs[a] * signs[b] >= 0) continue;
    if (countOrigins(a, b) > ORIGINS) signs[share < 1 / 2 ? a : b] = 0;
    else signs[splitLine(a, b, share)] = 0;
  }

  const faces: Map<number, { readonly corners: readonly number[]; low: boolean; high: boolean }> = new Map();
  for (const corners of cells) {
    const own: readonly number[] = corners.map((corner) => signs[corner]);
    const [low, high]: readonly boolean[] = [
      own.some((sign) => sign < 0),
      own.some((sign) => sign > 0),
    ];
    if (low && high) continue;
    // A closed cut can pass through every vertex while enclosing the entire cell.
    const below: boolean = low ||
      (!high &&
      strip.sideOf(middleOf(corners)) < 0);
    for (const face of listFaces(corners)) {
      if (face.some((corner) => signs[corner] !== 0)) continue;
      const key: number = keyOfFace(face, signs.length);
      const known = faces.get(key) ??
        { corners: face, low: false, high: false };
      faces.set(key, known);
      if (below) known.low = true;
      else known.high = true;
    }
  }
  let count: number = 0;
  for (const { corners, low, high } of faces.values()) {
    if (!low || !high) continue;
    if (!strip.holds(middleOf(corners))) continue;
    const passed: number = Math.max(
      ...corners.map((corner) => strip.secondOf(placeOf(corner))),
    );
    const [a, b, c]: readonly number[] = corners;
    lay({
      a,
      b,
      ...(c === undefined ? {} : { c }),
      second:
        width < 4
          ? passed
          : Math.min(
              cut.seconds[cut.seconds.length - 1],
              PICTURE * Math.ceil(passed / PICTURE - SAME),
            ),
      statement: cut.statement,
    });
    ++count;
  }
  return count;
}

/** A line of the mesh that goes from one side of the surface to the other. */
interface ICrossed {
  readonly key: number;
  readonly a: number;
  readonly b: number;

  /** Where it goes through, on the way from `a` to `b`. */
  readonly share: number;
}
