import {
  type AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometrySurfaceTreeOperations,
} from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperSum } from "../clearance/upperSum";
import type { ICrossingPart } from "../surface-crossing/ICrossingPart";
import { measureToCrossingTriangle } from "../surface-crossing/measureToCrossingTriangle";
import { readCrossingLabel } from "../surface-crossing/readCrossingLabel";
import { visitCrossingLabels } from "../surface-crossing/visitCrossingLabels";
import type { IRoomCell } from "./IRoomCell";
import type { IRoomLevel } from "./IRoomLevel";
import type { IRoomPlace } from "./IRoomPlace";
import type { IRoomReading } from "./IRoomReading";
import type { IRoomSearch } from "./IRoomSearch";
import type { IRoomSection } from "./IRoomSection";
import type { RoomAnswer } from "./RoomAnswer";
import type { RoomFeature } from "./RoomFeature";
import type { RoomPiece } from "./RoomPiece";
import { boxRoomPiece } from "./boxRoomPiece";
import { centreRoomPiece } from "./centreRoomPiece";
import { cutRoomCell } from "./cutRoomCell";
import { halveRoomPiece } from "./halveRoomPiece";
import { isRoomPieceNarrow } from "./isRoomPieceNarrow";
import { liftRoomCell } from "./liftRoomCell";
import { listRoomFeatures } from "./listRoomFeatures";
import { prepareRoomCells } from "./prepareRoomCells";
import { reachOfRoomPiece } from "./reachOfRoomPiece";

type Triple = readonly [number, number, number];

/**
 * Seek a place that lies deeper below two closed surfaces than the pair admits there, or tell that
 * there is none.
 *
 * Take a place in both bodies with a ball about it, and the nearest place of either surface. That
 * lies on a face, on an edge or at a corner, and the way from there to the middle of the ball leads
 * through a cell of this feature. Each place on the way lies as deep below both surfaces as it is
 * far from its start. So it is enough to look at one section of every cell, just below the limit.
 *
 * Off each section is cut what lies in the cells of both surfaces up to a height a little less
 * still. The cells hold every place that near, so all that is left lies deeper, and no triangle
 * goes through it. One winding question settles its side.
 *
 * - Nothing is left inside both: no common ball reaches the limit.
 * - A place is left: from it the way goes on to a place beyond what is admitted.
 * - Neither: narrower cells of edges and corners bring their heights closer to the limit, as those of
 *   faces are from the beginning. What the narrowest ones leave is told as `open`.
 */
export function searchSharedRoom({
  parts,
  labels,
  law,
  depths,
  tolerance,
  error,
  grain,
  budget,
}: IRoomSearch): RoomAnswer {
  const weights: Float64Array = new Float64Array(3);
  /** Whether the labels of a place change nothing. */
  const plain: boolean = law.even && law.counts === null;
  /** No ball in both boxes is greater. */
  const deepest: number = Math.min(
    ...parts.flatMap(({ tree: { box } }: ICrossingPart): readonly number[] =>
      [0, 1, 2].map((axis: number): number => upperSum(box[axis + 3]!, -box[axis]!) / 2),
    ),
  );
  // Beside greater errors only a room far greater than them can be told.
  const coarse: number = Math.max(64 * error, 4096 * grain);
  const cells: readonly IRoomLevel["cells"][] = COSINES.map(
    (cosine: number): IRoomLevel["cells"] =>
      parts.map((part: ICrossingPart) => prepareRoomCells(part, cosine)),
  );
  /**
   * What was met so far: whether both bodies hold a room at the limit at hand, a place that an
   * allowance admits, and the end of the budget.
   */
  const met: { room: boolean; admitted: IRoomPlace | null; end: boolean } = {
    room: false,
    admitted: null,
    end: false,
  };
  // Any place may lie so deep that no limit is set to it. Then nothing is asked of it.
  const finite: readonly number[] = depths.filter((depth: number): boolean => depth < Infinity);
  let open: boolean = false;
  for (const depth of finite) {
    const answer: RoomAnswer = follow(depth);
    if (answer.type === "beyond" || answer.type === "budget") return answer;
    if (answer.type === "open") open = true;
  }
  if (open) return { type: "open" };
  return met.admitted === null ? { type: "none" } : { type: "admitted", place: met.admitted };

  /**
   * Look for the places beyond `depth` where no more is admitted, from the limit on to twice as deep
   * each time, so that only regions near the way are asked.
   *
   * A way that goes deeper than all that is ever admitted shows a place beyond already where it
   * passes that depth, so it is followed no farther. Only where some labels are not asked it may
   * come to one that is later, which the greatest depth has to look for.
   */
  function follow(depth: number): RoomAnswer {
    const most: number =
      law.counts !== null && depth === finite[0]
        ? deepest
        : Math.min(deepest, upperSum(law.most, tolerance));
    let unknown: boolean = false;
    for (let limit: number = upperSum(depth, tolerance); ; limit *= 2) {
      const answer: RoomAnswer = sweep(depth, limit, Math.max(limit, Math.min(2 * limit, most)));
      if (answer.type === "beyond" || answer.type === "budget") return answer;
      if (answer.type === "open") unknown = true;
      if (plain || !met.room || 2 * limit >= most) return { type: unknown ? "open" : "none" };
    }
  }

  /** Look for the places that lie between `limit` and `reach` deep. */
  function sweep(depth: number, limit: number, reach: number): RoomAnswer {
    met.room = false;
    const sure: boolean = coarse <= limit;
    const least: number = sure ? lowerSum(limit, -2 * error) : coarse;
    const slight: number = Math.max(1 / 131_072, (64 * grain) / least);
    // Two ends can round in opposite directions. Across a face of width w this tilts
    // its normal by up to two grains over w. Keep that inside the margin of the cut.
    const faceWidth: number = Math.max(least / 67_108_864, (2 * grain) / slight);
    let missingFace: boolean = false;
    const asked: RoomFeature[][] = [[], []];
    for (const side of [0, 1])
      for (const feature of listRoomFeatures(parts[side]!, parts[1 - side]!.tree.box, least)) {
        const near: boolean | null = doesMeet(feature, side, least);
        if (near === null) return { type: "budget" };
        if (near) asked[side]!.push(feature);
      }
    for (const [number, cosine] of COSINES.entries()) {
      const level: IRoomLevel = {
        depth,
        limit,
        reach,
        least,
        slight,
        cosine,
        last: !sure || number === COSINES.length - 1,
        cells: cells[number]!,
      };
      for (const side of [0, 1]) {
        const left: RoomFeature[] = [];
        for (const feature of asked[side]!) {
          const sections: readonly IRoomCell[] = level.cells[side]!(feature);
          // A finer angular division cannot restore a missing face. Keep looking for a
          // witness elsewhere, but the remaining sections alone cannot exclude a room.
          if (number === 0 && feature.length === 3 &&
              (sections.length === 0 || isRoomPieceNarrow(sections[0]!.feet, faceWidth))) {
            missingFace = true;
            continue;
          }
          let settled: boolean = true;
          for (const cell of sections) {
            const answer: RoomAnswer = examine(cell, side, level);
            if (answer.type === "beyond" || answer.type === "budget") return answer;
            if (answer.type === "open") settled = false;
            // One place is all that is told of a depth that is admitted everywhere.
            if (plain && met.admitted !== null) return { type: "none" };
          }
          if (!settled) left.push(feature);
        }
        asked[side] = left;
      }
      if (asked[0]!.length === 0 && asked[1]!.length === 0)
        return { type: sure && !missingFace ? "none" : "open" };
      if (level.last) break;
    }
    return { type: "open" };
  }

  /**
   * Whether anything this near to a feature can lie in the other body.
   *
   * @returns `null` when the budget ends.
   */
  function doesMeet(feature: RoomFeature, side: number, distance: number): boolean | null {
    const { positions }: ICrossingPart = parts[side]!;
    const places: RoomPiece = feature.flatMap((vertex: number): readonly number[] =>
      Array.from(positions.subarray(3 * vertex, 3 * vertex + 3)),
    );
    function middle(axis: number): number {
      let sum: number = 0;
      for (let i: number = axis; i < places.length; i += 3) sum += places[i]! / feature.length;
      return sum;
    }
    const centre: Triple = [middle(0), middle(1), middle(2)];
    const radius: number = upperSum(reachOfRoomPiece(places, centre), distance);
    const other: ICrossingPart = parts[1 - side]!;
    if (!spend()) return null;
    const near: AutoMovieGeometryMeshInspectionOperations.INearestSurfacePoint =
      other.nearest(centre, { enough: radius })!;
    if (lowerSum(near.distance, -near.error) <= radius) return true;
    if (!spend()) return null;
    return isInside(other, centre);
  }

  /** Look at the section of one cell. */
  function examine(cell: IRoomCell, side: number, level: IRoomLevel): RoomAnswer {
    const { least, slight, cosine, last }: IRoomLevel = level;
    // The way over a face goes straight up. Over an edge or a corner it may lean by the angle.
    const height: number = least * (cell.both ? 1 - slight : cosine);
    const near: number = height * (1 - slight);
    const section: IRoomSection = {
      height,
      near,
      low: near * cosine,
      narrow: Math.max(2 * grain, height / 67_108_864),
      lost: 0,
    };
    const lid: RoomPiece = liftRoomCell(cell, height);
    if (!reachesInto(lid, parts[1 - side]!, near)) return { type: "none" };
    if (isRoomPieceNarrow(lid, section.narrow)) return { type: cell.both ? "open" : "none" };
    const held: readonly RoomPiece[] | null = confine(lid, 1 - side, level, section);
    if (held === null) return { type: "budget" };
    let settled: boolean = true;
    for (const piece of held) {
      const inner: readonly RoomPiece[] | null = confine(piece, side, level, section);
      if (inner === null) return { type: "budget" };
      for (const one of inner) {
        const answer: RoomAnswer = resolve(
          one, level, upperSum(level.reach, -height), plain ? (last ? 4 : 0) : last ? 8 : 4,
        );
        if (answer.type === "beyond" || answer.type === "budget") return answer;
        if (answer.type === "open") settled = false;
      }
    }
    // The dropped strips hide a way only where they cover what is kept about it.
    return {
      type: settled && 4 * section.lost * section.narrow <= height * slight ? "none" : "open",
    };
  }

  function spend(): boolean {
    if (budget.left < 1) {
      met.end = true;
      return false;
    }
    --budget.left;
    return true;
  }

  function isInside({ tree }: ICrossingPart, [x, y, z]: Triple): boolean {
    return AutoMovieGeometrySurfaceTreeOperations.countSurfaceTurns(tree, x, y, z) !== 0;
  }

  /** Whether a piece comes this deep into the box of a part, as a place on the way does. */
  function reachesInto(piece: RoomPiece, { tree }: ICrossingPart, depth: number): boolean {
    const box: readonly number[] = boxRoomPiece(piece);
    for (let axis: number = 0; axis < 3; ++axis)
      if (
        box[axis]! > upperSum(tree.box[axis + 3]!, -depth) ||
        box[axis + 3]! < lowerSum(tree.box[axis]!, depth)
      )
        return false;
    return true;
  }

  /**
   * The parts of a piece that lie inside a body, deeper below its surface than its cells are cut.
   *
   * @returns `null` when the budget ends.
   */
  function confine(
    piece: RoomPiece,
    side: number,
    level: IRoomLevel,
    section: IRoomSection,
  ): readonly RoomPiece[] | null {
    const part: ICrossingPart = parts[side]!;
    const { near, low, height }: IRoomSection = section;
    const centre: Triple = centreRoomPiece(piece);
    const radius: number = reachOfRoomPiece(piece, centre);
    if (!spend()) return null;
    const found: AutoMovieGeometryMeshInspectionOperations.INearestSurfacePoint =
      part.nearest(centre, { enough: low })!;
    if (found.distance <= near && isBeside(piece, part, found.triangle, near)) return [];
    let left: readonly RoomPiece[] = [piece];
    if (lowerSum(found.distance, -found.error) <= upperSum(radius, near)) {
      const beside: readonly IRoomCell[] = listRoomFeatures(part, boxRoomPiece(piece), near).flatMap(
        (feature: RoomFeature): readonly IRoomCell[] => {
          const all: readonly IRoomCell[] = level.cells[side]!(feature);
          // The cell of one side of a face is cut on both.
          return feature.length === 3 ? all.slice(0, 1) : all;
        },
      );
      // Many cells cost less where each half meets its own.
      const halves: readonly RoomPiece[] | null =
        beside.length > CROWD && radius > 4 * height ? halveRoomPiece(piece, centre, grain) : null;
      if (halves !== null) {
        const inside: RoomPiece[] = [];
        for (const half of keep(halves, section)) {
          const held: readonly RoomPiece[] | null = confine(half, side, level, section);
          if (held === null) return null;
          inside.push(...held);
        }
        return inside;
      }
      for (const cell of beside) {
        const next: RoomPiece[] = [];
        for (const one of left) {
          if (!spend()) return null;
          const rest: readonly RoomPiece[] | null = cutRoomCell(one, cell, cell.both ? near : low, grain);
          next.push(...(rest === null ? [one] : keep(rest, section)));
        }
        left = next;
        if (left.length === 0) return left;
      }
    }
    const inside: RoomPiece[] = [];
    for (const one of left) {
      if (!spend()) return null;
      if (isInside(part, centreRoomPiece(one))) inside.push(one);
    }
    return inside;
  }

  /** Drop the pieces that are too narrow, and count them. */
  function keep(pieces: readonly RoomPiece[], section: IRoomSection): readonly RoomPiece[] {
    const kept: readonly RoomPiece[] = pieces.filter(
      (piece: RoomPiece): boolean => !isRoomPieceNarrow(piece, section.narrow),
    );
    section.lost += pieces.length - kept.length;
    return kept;
  }

  /** Whether all of a piece lies this near to a triangle. It is farthest at one of its corners. */
  function isBeside(piece: RoomPiece, part: ICrossingPart, triangle: number, distance: number): boolean {
    for (let i: number = 0; i < piece.length; i += 3)
      if (
        measureToCrossingTriangle(part, triangle, [piece[i]!, piece[i + 1]!, piece[i + 2]!], weights) >
        distance
      )
        return false;
    return true;
  }

  /**
   * Tell whether a piece in both bodies leads to a place beyond what is admitted.
   *
   * @param rise Metres that a way goes on from the piece at the most.
   */
  function resolve(
    piece: RoomPiece,
    level: IRoomLevel,
    rise: number,
    halvings: number,
  ): RoomAnswer {
    met.room = true;
    const centre: Triple = centreRoomPiece(piece);
    const here: IRoomReading | null = measure(centre);
    const best: IRoomReading | null = here === null ? null : climb(here, level);
    if (here === null || best === null) return { type: "budget" };
    if (best.beyond) return { type: "beyond", place: best };
    const strictest: number | null = plain
      ? law.least
      : findStrictest(here, upperSum(reachOfRoomPiece(piece, centre), rise));
    if (met.end) return { type: "budget" };
    if (strictest === null) return { type: "none" };
    // What admits more was asked with a greater depth.
    if (strictest > level.depth) {
      if (best.counts && best.depth > level.limit) met.admitted ??= best;
      return { type: "none" };
    }
    const halves: readonly RoomPiece[] | null =
      halvings === 0 ? null : halveRoomPiece(piece, centre, grain);
    if (halves === null) return { type: "open" };
    let settled: boolean = true;
    for (const half of halves) {
      const answer: RoomAnswer = resolve(half, level, rise, halvings - 1);
      if (answer.type === "beyond" || answer.type === "budget") return answer;
      if (answer.type === "open") settled = false;
    }
    return { type: settled ? "none" : "open" };
  }

  /**
   * The least depth admitted at any place up to `shift` from one that was read, or `null` where none
   * is asked.
   */
  function findStrictest({ point, reaches }: IRoomReading, shift: number): number | null {
    const [first, second]: readonly ReadonlySet<number | null>[] = parts.map(
      (part: ICrossingPart, side: number): ReadonlySet<number | null> => {
        const held: ArrayLike<number> | null = labels[side]!;
        if (held === null) return new Set([null]);
        const found: Set<number | null> = new Set();
        visitCrossingLabels(
          part,
          held,
          point,
          reaches[side]!,
          // A place beside the border of a region belongs to both sides of it.
          upperSum(shift, tolerance),
          (label: number): boolean => {
            found.add(label);
            return true;
          },
          spend,
        );
        return found;
      },
    );
    let strictest: number | null = null;
    for (const a of first!)
      for (const b of second!)
        if (law.counts === null || law.counts(a, b))
          strictest = Math.min(strictest ?? Infinity, law.allow(a, b));
    return strictest;
  }

  /**
   * Go from a place in both bodies away from the nearer surface, as long as that leads clearly
   * deeper or to a place beyond what is admitted.
   *
   * Each step stays in the ball that is known to lie in both bodies, so no place needs its side.
   *
   * @returns The best reading, or `null` when the budget ends before one is beyond.
   */
  function climb(start: IRoomReading, { limit, slight }: IRoomLevel): IRoomReading | null {
    let best: IRoomReading = start;
    while (best.depth > 0) {
      const { depth, beyond }: IRoomReading = best;
      const deeper: IRoomReading | null = stepFrom(best, depth);
      if (deeper === null) return beyond ? best : null;
      if (deeper.depth >= 1.25 * depth && (deeper.beyond || !beyond)) {
        best = deeper;
        continue;
      }
      if (beyond) return best;
      // The room may end between both places. Then go on only just beyond the limit.
      const way: number = limit + 4 * error + limit * slight - best.near.distance;
      if (way <= 0 || way >= depth) return best;
      const aimed: IRoomReading | null = stepFrom(best, way);
      return aimed === null || aimed.beyond || aimed.depth > depth ? aimed : best;
    }
    return best;
  }

  /** Read a place farther from the nearer surface. */
  function stepFrom({ point: [x, y, z], near }: IRoomReading, way: number): IRoomReading | null {
    const u: number = x - near.point[0];
    const v: number = y - near.point[1];
    const w: number = z - near.point[2];
    const share: number = way / Math.sqrt(u * u + v * v + w * w);
    return measure([x + u * share, y + v * share, z + w * share]);
  }

  /** How deep a place lies below both surfaces, and what is admitted there. */
  function measure(point: Triple): IRoomReading | null {
    const found: AutoMovieGeometryMeshInspectionOperations.INearestSurfacePoint[] = [];
    for (const part of parts) {
      if (!spend()) return null;
      // With a distance that is enough, no earlier answer changes which one is found.
      found.push(part.nearest(point, { enough: 0 })!);
    }
    const [one, other]: readonly number[] = found.map(({ distance, error: rounding }): number =>
      lowerSum(lowerSum(distance, -rounding), -error),
    );
    const [a, b]: readonly (number | null)[] = found.map((near, side): number | null =>
      readCrossingLabel({ heldLabels: labels[side]!, holder: parts[side]! }, near),
    );
    const depth: number = Math.min(one!, other!);
    const allowed: number = law.allow(a!, b!);
    const counts: boolean = law.counts === null || law.counts(a!, b!);
    return {
      point,
      depth,
      allowed,
      counts,
      beyond: counts && depth > upperSum(allowed, tolerance),
      near: found[one! <= other! ? 0 : 1]!,
      reaches: found.map(({ distance, error: rounding }): number => upperSum(distance, rounding)),
    };
  }
}

/**
 * The cosines of 30 degrees and of its halves down to 3.75.
 *
 * Where a room rests on edges and corners, a level leaves what lies deeper than the square of its
 * cosine times the limit, so the last one leaves half a hundredth below the limit undecided.
 */
const COSINES: readonly number[] = [0, 1, 2].reduce(
  (cosines: readonly number[]): readonly number[] => [
    ...cosines,
    Math.sqrt((1 + cosines[cosines.length - 1]!) / 2),
  ],
  [Math.sqrt(3) / 2],
);

/** The number of cells beside a piece from which it is halved before it is cut. */
const CROWD: number = 64;
