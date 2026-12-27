import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { GARMENT_LANES } from "./GARMENT_LANES";
import type { IGarmentOutline } from "./IGarmentOutline";
import type { IGarmentRing } from "./IGarmentRing";
import type { IGarmentSection } from "./IGarmentSection";
import type { IGarmentStrip } from "./IGarmentStrip";
import { anchorGarmentStrip } from "./anchorGarmentStrip";
import { fitGarmentOutline } from "./fitGarmentOutline";
import { laneGarmentOutline } from "./laneGarmentOutline";
import { outlineGarmentSection } from "./outlineGarmentSection";
import { readGarmentRow } from "./readGarmentRow";
import { slideGarmentStrips } from "./slideGarmentStrips";
import { spotGarmentOutline } from "./spotGarmentOutline";

/**
 * Lay pieces round a part of a wearer.
 *
 * At each section the outline of the part is moved out until it is as long as the cloth that goes round
 * it there, and each layer lies on the one below. Up and down from its seat the cloth runs along these outlines,
 * so that a side of the part that lies square to its line takes cloth too. The pieces slide round until their
 * seams come together. Where two pieces of a layer cover the same place, the one stated first lies on the other,
 * and so does the last end of a piece that goes round more than once.
 *
 * @param strips The pieces, in the order in which they are stated.
 * @param sections The part at equal steps of level, from `low` on.
 * @param seat Level at which the cloth lies as high as it does flat.
 * @param seams Pairs of draw vertices that are sewn or closed.
 * @param laps Metres of cloth of each layer that lie on its other end once it is closed.
 * @param gap Metres that the innermost cloth keeps from the part.
 * @param apart Metres between two cloths that lie on each other.
 * @returns World place of each draw vertex.
 * @reference [Humanoit](https://github.com/azakhary/humanoit): a piece goes along the section at its level, which lies as far off the body as the cloth is wider
 */
export function layGarmentRing(props: {
  ring: IGarmentRing;
  strips: readonly IGarmentStrip[];
  sections: readonly IGarmentSection[];
  low: number;
  step: number;
  seat: number;
  seams: readonly (readonly [number, number])[];
  laps: ReadonlyMap<number, number>;
  gap: number;
  apart: number;
}): Map<number, IAutoMovieVector3> {
  const { ring, strips, sections, low, step, seat, seams, laps, gap, apart } = props;
  const last: number = sections.length - 1;
  const spans = strips.map(({ levels }) => {
    let start: number = last;
    let end: number = 0;
    for (const level of levels.values()) {
      const row: number = rowOf(level);
      start = Math.min(start, row);
      end = Math.max(end, row);
    }
    return { start, end };
  });
  const layers: readonly number[] = [...new Set(strips.map(({ layer }) => layer))].sort(
    (a, b) => a - b,
  );
  /** For each layer the outline of each section, as long as its cloth. */
  const outlines: Map<number, IGarmentOutline[]> = new Map();
  let below: Float64Array = new Float64Array(sections.length).fill(gap);
  let covered: number = 0;
  for (const layer of layers) {
    // Layers of other parts, which nobody states here, still take their room.
    const least: Float64Array = below.map(
      (offset) => offset + (layer - covered) * apart,
    );
    const offsets: Float64Array = least.map((offset, row) => {
      // A horizontal seam ends one strip where another begins. Take the
      // larger of the two one-sided limits, counting through strips in both.
      let before: number = 0;
      let after: number = 0;
      for (const [i, strip] of strips.entries()) {
        if (strip.layer !== layer) continue;
        const width: number = Math.max(0, strip.most[row]! - strip.least[row]!);
        const { start, end } = spans[i]!;
        if (start < row || start === end) before += width;
        if (end > row || start === end) after += width;
      }
      const width: number = Math.max(before, after) - (laps.get(layer) ?? 0);
      return fitGarmentOutline(sections[row]!, offset, width);
    });
    outlines.set(
      layer,
      sections.map((section, row) =>
        outlineGarmentSection(section, offsets[row]!),
      ),
    );
    below = offsets;
    covered = layer;
  }

  /** Way along the outline of each section to the place where a piece passes the line. */
  const anchors: Float64Array[] = strips.map(({ layer, azimuth }) =>
    Float64Array.from(outlines.get(layer)!, (outline) =>
      anchorGarmentStrip(outline, azimuth),
    ),
  );
  const owners: Map<number, number> = new Map(
    strips.flatMap(({ draws }, i) =>
      draws.map((draw): [number, number] => [draw, i]),
    ),
  );
  const moves: Float64Array = slideGarmentStrips(strips.length, seams.flatMap((
    [from, to],
  ) => {
    const [a, b] = [owners.get(from), owners.get(to)];
    if (a === undefined || b === undefined) return [];
    const row: number = Math.round(rowOf((strips[a]!.levels.get(from)! + strips[b]!.levels.get(to)!) / 2));
    // Free ends can fold across the end of the support. The stitches draw
    // them together without rotating the part that rests on the support.
    if (sections[row]!.extended) return [];
    const share = (i: number, draw: number): number =>
      (anchors[i]![row]! + strips[i]!.ways.get(draw)!) / lengthOf(i, row);
    const turn: number = share(b, to) - share(a, from);
    return [{ a, b, gap: (turn - Math.round(turn)) * (lengthOf(a, row) + lengthOf(b, row)) / 2 }];
  }));

  const laid: Map<number, IAutoMovieVector3> = new Map();
  for (const [i, strip] of strips.entries())
    for (const draw of strip.draws) {
      const { at, level } = reach(
        i,
        strip.levels.get(draw)!,
        strip.ways.get(draw)!,
      );
      const row: number = Math.min(Math.floor(at), Math.max(0, last - 1));
      const [p, q] = [
        spot(i, row, strip.ways.get(draw)!),
        spot(i, Math.min(last, row + 1), strip.ways.get(draw)!),
      ];
      const { origin, side, front } = ring.frame(level);
      laid.set(
        draw,
        V.addScaled(
          V.addScaled(origin, side, p[0] + (at - row) * (q[0] - p[0])),
          front,
          p[1] + (at - row) * (q[1] - p[1]),
        ),
      );
    }
  return laid;

  function rowOf(level: number): number {
    return readGarmentRow(level, low, step, last);
  }
  function lengthOf(i: number, row: number): number {
    return outlines.get(strips[i]!.layer)![row]!.cumulative[GARMENT_LANES]!;
  }
  /**
   * The section, with its share of the way to the next, that a place of the flat cloth reaches from the seat.
   *
   * The height of the flat cloth runs along the outlines. Where they widen or narrow it is used up on the way
   * out or in, and the cloth reaches less far along the line. The line's own bend counts for nothing.
   * The way is measured straight between neighbouring sections, so a side square to the line is slanted by as much
   * as they lie apart there.
   */
  function reach(
    i: number,
    level: number,
    way: number,
  ): { at: number; level: number } {
    if (step === 0) return { at: 0, level };
    let at: number = rowOf(seat);
    let left: number = level - (low + at * step);
    const sign: number = left < 0 ? -1 : 1;
    left *= sign;
    let p: readonly [number, number] = between(i, at, way);
    while (left > 0) {
      const next: number = sign > 0
        ? Math.min(last, Math.floor(at) + 1)
        : Math.max(0, Math.ceil(at) - 1);
      if (next === at) break;
      const q: readonly [number, number] = between(i, next, way);
      const run: number = AutoMovieGeometryMath.hypot(
        (next - at) * step,
        q[0] - p[0],
        q[1] - p[1],
      );
      if (run >= left) {
        at += (next - at) * left / run;
        break;
      }
      left -= run;
      [at, p] = [next, q];
    }
    return { at, level: low + at * step };
  }
  /** The place on the outlines between two sections, without the plies below. */
  function between(
    i: number,
    at: number,
    way: number,
  ): readonly [number, number] {
    const row: number = Math.floor(at);
    const p: readonly [number, number] = rest(i, row, way);
    if (row === at) return p;
    const q: readonly [number, number] = rest(i, row + 1, way);
    return [
      p[0] + (at - row) * (q[0] - p[0]),
      p[1] + (at - row) * (q[1] - p[1]),
    ];
  }
  function rest(
    i: number,
    row: number,
    way: number,
  ): readonly [number, number] {
    const outline: IGarmentOutline = outlines.get(strips[i]!.layer)![row]!;
    return spotGarmentOutline(
      outline,
      laneGarmentOutline(outline, anchors[i]![row]! + way + moves[i]!),
    );
  }
  function spot(
    i: number,
    row: number,
    way: number,
  ): readonly [number, number] {
    const { layer, least, most } = strips[i]!;
    const length: number = lengthOf(i, row);
    const target: number = anchors[i]![row]! + way + moves[i]!;
    // The perimeter and both anchors accumulate one rounded chord per lane.
    // A common boundary has no area on which to place another ply.
    const rounding: number = 3 * GARMENT_LANES * Number.EPSILON * length;
    let lifts: number = Math.max(0, Math.floor((Math.min(way, most[row]!) - least[row]! - rounding) / length)) ||
      0;
    for (let k: number = i + 1; k < strips.length; ++k) {
      const other: IGarmentStrip = strips[k]!;
      if (other.layer !== layer || other.most[row]! <= other.least[row]!)
        continue;
      if (spans[k]!.start >= spans[i]!.end || spans[k]!.end <= spans[i]!.start)
        continue;
      const past: number = target -
        (anchors[k]![row]! +
        other.least[row]! +
        moves[k]!);
      const into: number = past - length * Math.floor(past / length);
      const span: number = other.most[row]! - other.least[row]!;
      if ((into > rounding && into < span - rounding) ||
        (into <= rounding && into + length < span - rounding)) ++lifts;
    }
    const [x, z] = rest(i, row, way);
    const [u, v] = sections[row]!.centre;
    const out: number = 1 +
      lifts * apart / AutoMovieGeometryMath.hypot(x - u, z - v);
    return [u + out * (x - u), v + out * (z - v)];
  }
}
