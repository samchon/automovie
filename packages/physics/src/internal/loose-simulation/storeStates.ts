import type { IAutoMovieStagedLoose } from "@automovie/interface";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseGrowth } from "./ILooseGrowth";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseTrack } from "./ILooseTrack";
import { SETTLED } from "./SETTLED";
import { findStoreMover } from "./findStoreMover";
import { squared } from "./squared";
import { trackMatter } from "./trackMatter";

/** Share of the tolerance by which the stored cubics may miss the states between them. */
const SHARE: number = 1 / 10;

/** Seconds by which two frames of one length differ through rounding, and shares of a length that are none. */
const SAME: number = 1 / 1_073_741_824;

/**
 * Store the states of each part that is made of points, as few as the cubics between them allow.
 *
 * One cubic goes over as many frames as it can while it stays near every state that was
 * kept, and over a part of a frame where it can not go over a whole one. The finest
 * cubics pass through all of these states but those of an impact, and near these. A block
 * has one step, so a new one begins where the length of the cubics changes.
 *
 * What rests is one state, however long it rests. A step knows the places to the change that ends
 * its rounds, so what moves by less than that in the axes in which it is stored rests there.
 *
 * A part that was cut has the points of its last mesh from the begin on, and its first block states where they come from.
 *
 * @param one The request with the meshes at the end.
 * @param spans Frames whose states all have the points of these.
 * @param begun The request as it began.
 * @param growth Where the points come from in that one, or `null` when they are the same.
 * @returns For each part its blocks in order of time.
 */
export function storeStates(
  one: ILooseCase,
  spans: readonly (readonly ILooseFrame[])[],
  begun: Pick<ILooseCase, "matters">,
  growth: ILooseGrowth | null,
): readonly (readonly IAutoMovieStagedLoose[])[] {
  const frames: readonly ILooseFrame[] = spans.flat();
  return one.matters.map((matter, number) => {
    const mover: number = findStoreMover(one, matter);
    const tracks: readonly ILooseTrack[] = trackMatter(one, matter, mover, spans);
    let done: number = 0;
    const { first, count, mesh }: ILooseMatter = matter;
    const { first: old, mesh: whole }: ILooseMatter = begun.matters[number];
    const change: Pick<IAutoMovieStagedLoose, "from" | "cells"> = growth === null || mesh === whole ? {} : {
      from: { points: growth.points.slice(3 * first, 3 * (first + count)).map((
        point,
      ) => point - old), weights: growth.weights.slice(3 * first, 3 * (first + count)) }, cells: mesh.cells,
    };
    return layTracks(tracks, SHARE * one.distance, SETTLED * one.distance, mover >= 0).map((
      { tracks: own, pieces, error },
      block,
    ): IAutoMovieStagedLoose => {
      const met: readonly ILooseFrame[] = frames.slice(done, done += own.length);
      const [start, end]: [number, number] = [own[0].start, own[own.length - 1].end];
      const width: number = 3 * count;
      const places: Float32Array = new Float32Array(width * (pieces + 1));
      const speeds: Float32Array = new Float32Array(width * (pieces + 1));
      for (let knot: number = 0; knot <= pieces; ++knot) {
        const read: IKnot = readKnot(own, pieces, knot, mover >= 0);
        places.set(read.places, width * knot);
        if (pieces > 0) speeds.set(read.speeds, width * knot);
      }
      // Between two states a point may lie off its computed way, and so deeper in what it touches.
      const touches: boolean = met.some(({ steps }) => steps.some((step) => step.touches.some((
        touch,
      ) => touch.pair.cord === number)));
      return {
        part: matter.part.loose!, interval: { start, end }, step: (end - start) / Math.max(1, pieces), points: count, ...(block === 0 ? change : {}),
        link: mover < 0 ? -1 : one.movers[mover].link, places, speeds, error,
        depth: one.links ? Math.max(...met.map(({ depth }) => depth)) + (touches ? error : 0) : null,
      };
    });
  });
}

/** Places and speeds of all points of a part at one second. */
type IKnot = Pick<ILooseTrack["states"][number], "places" | "speeds">;

/** Equal cubics over some frames of one length. */
interface ILaid {
  /** The frames. */
  readonly tracks: readonly ILooseTrack[];

  /** How many cubics lie over all of them. 0 where everything rests. */
  readonly pieces: number;

  /** Greatest distance of a computed state from them, metres. */
  readonly error: number;
}

/**
 * Lay the cubics over all frames, and join those of one length.
 *
 * @param still Metres that are no movement.
 */
function layTracks(
  tracks: readonly ILooseTrack[],
  most: number,
  still: number,
  carried: boolean,
): readonly ILaid[] {
  const out: ILaid[] = [];
  for (let from: number = 0; from < tracks.length;) {
    const { states: [first], span, start, end } = tracks[from];
    let to: number = from;
    while (to < tracks.length && rests(tracks[to], first, still)) ++to;
    if (to > from) {
      const own: readonly ILooseTrack[] = tracks.slice(from, to);
      const standing: IKnot = readKnot(own, 0, 0, carried);
      out.push({
        tracks: own,
        pieces: 0,
        error: Math.max(
          ...own.flatMap(({ states }) => states.map(({ places }) => measureMost(places, standing.places))),
        ),
      });
      from = to;
      continue;
    }
    for (++to; to < tracks.length; ++to) {
      const next: ILooseTrack = tracks[to];
      if (
        next.span !== span ||
        Math.abs(next.end - next.start - end + start) > SAME ||
        rests(next, next.states[0], still)
      )
        break;
    }
    out.push(...layRun(tracks.slice(from, to), most));
    from = to;
  }
  return out;
}

/** Whether all points of a frame stand where a state has them, to within some metres. */
function rests(
  { states, start, end }: ILooseTrack,
  { places: stands }: IKnot,
  still: number,
): boolean {
  return states.every(
    ({ places, speeds }) => speeds.every((speed) => Math.abs(speed) * (end - start) <= still) && measureMost(places, stands) <= still,
  );
}

/** Greatest distance of a point from where another state has it, metres. */
function measureMost(places: Float64Array, stands: Float64Array): number {
  let most: number = 0;
  for (let at: number = 0; at < places.length; at += 3)
    most =
      Math.max(most, Math.sqrt(squared(places[at] - stands[at]) + squared(places[at + 1] - stands[at + 1]) + squared(places[at + 2] - stands[at + 2])));
  return most;
}

/** Lay cubics over frames of one length, with lengths that are halved where they miss. */
function layRun(
  tracks: readonly ILooseTrack[],
  most: number,
): readonly ILaid[] {
  const whole: number | null = measureMiss(tracks, 1, most);
  if (whole !== null) return [{ tracks, pieces: 1, error: whole }];
  const out: ILaid[] = [];
  function push(
    own: readonly ILooseTrack[],
    pieces: number,
    error: number,
  ): void {
    const before: ILaid | undefined = out[out.length - 1];
    if (before && before.tracks.length * pieces === own.length * before.pieces)
      out[out.length -
        1] =
        { tracks: [...before.tracks, ...own], pieces: before.pieces + pieces, error: Math.max(before.error, error) };
    else out.push({ tracks: own, pieces, error });
  }
  function lay(from: number, size: number): void {
    if (from >= tracks.length) return;
    const own: readonly ILooseTrack[] = tracks.slice(from, from + size);
    if (size === 1)
      for (let pieces: number = 1;; pieces *= 2) {
        const error: number | null = measureMiss(
          own,
          pieces,
          pieces < own[0].count ? most : Infinity,
        );
        if (error !== null) return push(own, pieces, error);
      }
    const error: number | null =
      own.length === size && !(from === 0 && size === tracks.length)
        ? measureMiss(own, 1, most)
        : null;
    if (error !== null) return push(own, 1, error);
    lay(from, size / 2);
    lay(from + size / 2, size / 2);
  }
  let size: number = 1;
  while (size < tracks.length) size *= 2;
  lay(0, size);
  return out;
}

/**
 * Read the state between two of the equal cubics over some frames.
 *
 * At the end of a frame it is the one before what changes there, and at its begin the one after.
 */
function readKnot(
  tracks: readonly ILooseTrack[],
  pieces: number,
  knot: number,
  carried: boolean = false,
): IKnot {
  // Preserve a resting world placement. In moving axes use the terminal transform
  // so a resumed request stores the same local coordinates.
  if (pieces === 0 && !carried) return tracks[0].states[0];
  if (knot === pieces) {
    const { states } = tracks[tracks.length - 1];
    return states[states.length - 1];
  }
  const share: number = (tracks.length * knot) / pieces;
  const track: ILooseTrack = tracks[Math.floor(share)];
  const { states, start, end } = track;
  if (share === Math.floor(share)) return states[0];
  const second: number = start + (end - start) * (share - Math.floor(share));
  // Binary search for the last non-degenerate interval `[states[k], states[k+1]]` with `states[k].second <= second + SAME`.
  let piece: number = 0;
  if (states.length > 2) {
    let lo: number = 0;
    let hi: number = states.length - 2;
    const cutoff: number = second + SAME;
    while (lo < hi) {
      const mid: number = (lo + hi + 1) >> 1;
      if (states[mid]!.second <= cutoff) lo = mid;
      else hi = mid - 1;
    }
    // Step back past any zero-length impact duplicate at `lo`.
    while (lo > 0 && states[lo + 1]!.second <= states[lo]!.second) --lo;
    if (states[lo + 1]!.second > states[lo]!.second && states[lo]!.second <= cutoff)
      piece = lo;
  } else if (
    states.length === 2 &&
    states[1]!.second > states[0]!.second &&
    states[0]!.second <= second + SAME
  ) {
    piece = 0;
  }
  const [from, to]: readonly ILooseTrack["states"][number][] = [
    states[piece],
    states[piece + 1],
  ];
  const length: number = to.second - from.second;
  const u: number = Math.min(1, Math.max(0, (second - from.second) / length));
  // At a computed second the stored numbers are those that were computed.
  if (u <= SAME) return from;
  if (u >= 1 - SAME) return to;
  const places: Float64Array = new Float64Array(from.places.length);
  const speeds: Float64Array = new Float64Array(from.places.length);
  const u2: number = u * u;
  const u3: number = u2 * u;
  const h00: number = 2 * u3 - 3 * u2 + 1;
  const h10: number = (u3 - 2 * u2 + u) * length;
  const h01: number = -2 * u3 + 3 * u2;
  const h11: number = (u3 - u2) * length;
  const invLen: number = 1 / length;
  const dh00: number = (6 * u2 - 6 * u) * invLen;
  const dh10: number = 3 * u2 - 4 * u + 1;
  const dh01: number = (-6 * u2 + 6 * u) * invLen;
  const dh11: number = 3 * u2 - 2 * u;
  const fromPlaces: Float64Array = from.places;
  const fromSpeeds: Float64Array = from.speeds;
  const toPlaces: Float64Array = to.places;
  const toSpeeds: Float64Array = to.speeds;
  for (let k: number = 0; k < places.length; ++k) {
    const a: number = fromPlaces[k]!;
    const v: number = fromSpeeds[k]!;
    const b: number = toPlaces[k]!;
    const w: number = toSpeeds[k]!;
    places[k] = h00 * a + h10 * v + h01 * b + h11 * w;
    speeds[k] = dh00 * a + dh10 * v + dh01 * b + dh11 * w;
  }
  return { places, speeds };
}

/**
 * Find how far the computed states of some frames lie off equal cubics over them.
 *
 * @returns Metres, or `null` when it is more than is allowed.
 */
function measureMiss(
  tracks: readonly ILooseTrack[],
  pieces: number,
  allowed: number,
): number | null {
  const [start, end]: [number, number] = [
    tracks[0].start,
    tracks[tracks.length - 1].end,
  ];
  const length: number = (end - start) / pieces;
  const knots: readonly IKnot[] = Array.from(
    { length: pieces + 1 },
    (_, knot) => readKnot(tracks, pieces, knot),
  );
  const allowedSq: number = allowed * allowed;
  let mostSq: number = 0;
  for (const { states } of tracks)
    for (const { second, places } of states) {
      const piece: number = Math.min(
        pieces - 1,
        Math.max(0, Math.floor((second - start) / length + SAME)),
      );
      const u: number = (second - start) / length - piece;
      if (Math.abs(u) <= SAME || Math.abs(1 - u) <= SAME) continue;
      const u2: number = u * u;
      const u3: number = u2 * u;
      const h00: number = 2 * u3 - 3 * u2 + 1;
      const h10: number = (u3 - 2 * u2 + u) * length;
      const h01: number = -2 * u3 + 3 * u2;
      const h11: number = (u3 - u2) * length;
      const knotA: IKnot = knots[piece]!;
      const knotB: IKnot = knots[piece + 1]!;
      const pA: Float64Array = knotA.places;
      const vA: Float64Array = knotA.speeds;
      const pB: Float64Array = knotB.places;
      const vB: Float64Array = knotB.speeds;
      for (let at: number = 0; at < places.length; at += 3) {
        const dx: number = h00 * pA[at]! + h10 * vA[at]! + h01 * pB[at]! + h11 * vB[at]! - places[at]!;
        const dy: number = h00 * pA[at + 1]! + h10 * vA[at + 1]! + h01 * pB[at + 1]! + h11 * vB[at + 1]! - places[at + 1]!;
        const dz: number = h00 * pA[at + 2]! + h10 * vA[at + 2]! + h01 * pB[at + 2]! + h11 * vB[at + 2]! - places[at + 2]!;
        const square: number = dx * dx + dy * dy + dz * dz;
        if (square > mostSq) {
          if (square > allowedSq) return null;
          mostSq = square;
        }
      }
    }
  return Math.sqrt(mostSq);
}
