import type { IAutoMovieStagedLoose } from "@automovie/interface";

import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseGrowth } from "./ILooseGrowth";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseTrack } from "./ILooseTrack";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import { POINT_FIT_SHARE } from "./POINT_FIT_SHARE";
import { SETTLED } from "./SETTLED";
import { enterFrame } from "./enterFrame";
import { findStoreMover } from "./findStoreMover";
import { readMover } from "./readMover";
import { trackMatter } from "./trackMatter";
import { withLooseWorkspace } from "./withLooseWorkspace";

/**
 * Store the states of each part that is made of points, as few as the cubics between them allow.
 *
 * One cubic goes over as many frames as it can while it stays near every state that was
 * kept, and over a part of a frame where it can not go over a whole one. The finest
 * cubics retain the original rows rounded to Float32. Their reported errors include any rounding that
 * subdivision cannot remove. A block has one step, so a new one begins where the length of the cubics changes.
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
 * @param lag Error rows available for testing a single lag frame until the first ordinary fit.
 * @returns For each part its blocks in order of time.
 */
export function storeStates(
  one: ILooseCase,
  spans: readonly (readonly ILooseFrame[])[],
  begun: Pick<ILooseCase, "matters">,
  growth: ILooseGrowth | null,
  lag?: { scratch: Float64Array; retire: () => void },
): readonly (readonly IAutoMovieStagedLoose[])[] {
  const frames: readonly ILooseFrame[] = spans.flat();
  let scratch = lag?.scratch;
  return one.matters.map((matter, number) => withLooseWorkspace(one.work, (workspace) => {
    const mover: number = findStoreMover(one, matter);
    const most = POINT_FIT_SHARE * one.distance;
    const still = SETTLED * one.distance;
    const frame = frames.length === 1 ? frames[0] : undefined;
    let links: Float64Array[] | undefined;
    let standing: ILaid | undefined;
    if (scratch && frame && !frame.jumps && frame.states.length === 2 && mover >= 0 &&
        frame.start === frame.states[0].second && frame.end === frame.states[1].second &&
        frame.end > frame.start && scratch.length >= 12 + 1.5 * matter.count) {
      workspace?.work.debit("operations", 2);
      // A skipped span last read its start. An integrated piece sampled
      // its end last. Read that side before evicting the carrier frame.
      // Both frame copies are still made and charged, even on a hit.
      const carrier = one.movers[mover];
      const quiet = frame.states[0].places === frame.states[1].places;
      const terminal = quiet ? undefined : readMover(carrier, null, frame.end, "left");
      const initial = readMover(carrier, null, frame.start, "right");
      links = [initial, terminal ?? readMover(carrier, null, frame.end, "left")];
      standing = fitStanding(frame, matter, links, scratch, most, still, workspace);
    }
    // Ordinary fits allocate their own rows. Do not overlap them with the
    // integration reservation or reuse the retired rows for another part.
    if (!standing && scratch) {
      scratch = undefined;
      lag?.retire();
    }
    let done: number = 0;
    const { first, count, mesh }: ILooseMatter = matter;
    const { first: old, mesh: whole }: ILooseMatter = begun.matters[number];
    const change: Pick<IAutoMovieStagedLoose, "from" | "cells"> = growth === null || mesh === whole ? {} : {
      from: { points: growth.points.slice(3 * first, 3 * (first + count)).map((
        point,
      ) => point - old), weights: growth.weights.slice(3 * first, 3 * (first + count)) }, cells: mesh.cells,
    };
    const laid = standing ? [standing] : layTracks(
      trackMatter(one, matter, mover, spans, workspace, links), most, still, mover >= 0, workspace,
    );
    return laid.map((
      { start, end, step, knots, error },
      block,
    ): IAutoMovieStagedLoose => {
      while (done < frames.length && frames[done].end <= start) ++done;
      let through: number = done;
      while (through < frames.length && frames[through].start < end) ++through;
      const met: readonly ILooseFrame[] = frames.slice(done, through);
      const width: number = 3 * count;
      const places: Float32Array = knots.length === 1 ? knots[0].places : new Float32Array(width * knots.length);
      const speeds: Float32Array = knots.length === 1 ? knots[0].speeds : new Float32Array(width * knots.length);
      if (knots.length > 1)
        for (const [knot, read] of knots.entries()) {
          one.work?.debit("operations");
          one.work?.debit("traversed", 2 * (read.places.byteLength + read.speeds.byteLength));
          places.set(read.places, width * knot);
          speeds.set(read.speeds, width * knot);
        }
      // Between two states a point may lie off its computed way, and so deeper in what it touches.
      const touches: boolean = met.some(({ steps }) => steps.some((step) => step.touches.some((
        touch,
      ) => touch.pair.cord === number)));
      return {
        part: matter.part.loose!, interval: { start, end }, step, points: count, ...(block === 0 ? change : {}),
        link: mover < 0 ? -1 : one.movers[mover].link, places, speeds, error,
        depth: one.links ? upperSum(Math.max(...met.map(({ depth }) => depth)), touches ? error : 0) : null,
      };
    });
  }));
}

/** One side of a retained step. */
type IKnot = ILooseTrack["states"][number];

/** The actual payload of one knot, with conversion errors in metres and metres per second. */
interface IStored {
  readonly places: Float32Array;
  readonly speeds: Float32Array;
  readonly placeError: number;
  readonly speedError: number;
}

/** A uniform run. A single knot represents rest. */
interface ILaid {
  readonly start: number;
  end: number;
  readonly step: number;
  readonly knots: Pick<IStored, "places" | "speeds">[];
  error: number;
}

/**
 * Fuse the two local transforms, rest check and Hermite endpoint bounds per point.
 * The standing cubic is constant with zero derivative. Its only conversion is
 * the terminal local position. Neither endpoint may alias the integration rows.
 */
function fitStanding(
  { start, end, states }: ILooseFrame,
  { first, count }: ILooseMatter,
  links: readonly Float64Array[],
  scratch: Float64Array,
  most: number,
  still: number,
  workspace?: ILooseWorkspace,
): ILaid | undefined {
  const step = end - start;
  if (step === Infinity) return undefined;
  const third = step / 3;
  // A skipped quiet span shares its world rows. Reuse their local transform
  // only if the one-sided carrier frames agree, including signed zeros.
  const shared = states[0].places === states[1].places &&
    states[0].speeds === states[1].speeds &&
    links[0].every((value, i) => Object.is(value, links[1][i]));
  const a = scratch.subarray(0, 3);
  const u = scratch.subarray(3, 6);
  const b = shared ? a : scratch.subarray(6, 9);
  const v = shared ? u : scratch.subarray(9, 12);
  const rounded = new Float32Array(scratch.buffer, scratch.byteOffset + 12 * Float64Array.BYTES_PER_ELEMENT, 3 * count);
  let error = 0;
  for (let i = 0; i < rounded.length; i += 3) {
    workspace?.work.debit("operations");
    const at = 3 * first + i;
    for (let k = 0; k < 3; ++k) {
      a[k] = states[0].places[at + k];
      u[k] = states[0].speeds[at + k];
      if (!shared) {
        b[k] = states[1].places[at + k];
        v[k] = states[1].speeds[at + k];
      }
    }
    enterFrame(links[0], a, u);
    if (!shared) enterFrame(links[1], b, v);
    let left = 0;
    let right = 0;
    for (let k = 0; k < 3; ++k) {
      if (!(Math.abs(u[k]) * step <= still && Math.abs(v[k]) * step <= still &&
          Math.abs(a[k] - b[k]) <= still)) return undefined;
      rounded[i + k] = b[k];
      const value = rounded[i + k];
      if (Math.abs(value) === Infinity) return undefined;
      left += Math.abs(value - a[k]) + third * Math.abs(u[k]);
      right += Math.abs(value - b[k]) + third * Math.abs(v[k]);
    }
    error = Math.max(error, Math.max(left, right) * (1 + SPARE));
    if (!(error <= most)) return undefined;
  }
  const knot = { places: rounded.slice(), speeds: new Float32Array(rounded.length) };
  return { start, end, step, knots: [knot], error };
}

/** Round only endpoints that the subdivision actually needs. */
function roundKnot({ places, speeds }: IKnot, rest: boolean, workspace?: ILooseWorkspace): IStored {
  workspace?.work.debit("operations", places.length / 3);
  // Two Float32 vectors per point. Keep the candidate through acceptance.
  workspace?.doubles(places.length);
  const p: Float32Array = new Float32Array(places.length);
  const v: Float32Array = new Float32Array(places.length);
  let placeError: number = 0;
  let speedError: number = 0;
  for (let at: number = 0; at < places.length; at += 3) {
    let position: number = 0;
    let rate: number = 0;
    for (let k: number = at; k < at + 3; ++k) {
      const x: number = places[k];
      const y: number = speeds[k];
      p[k] = x;
      if (!rest) v[k] = y;
      position += Math.abs(p[k] - x);
      rate += Math.abs(v[k] - y);
    }
    placeError = Math.max(placeError, position);
    speedError = Math.max(speedError, rate);
  }
  return { places: p, speeds: v, placeError, speedError };
}

/** Prefer a single stationary knot, then a single cubic, then shorter source intervals. */
function layTracks(
  tracks: readonly ILooseTrack[],
  most: number,
  still: number,
  carried: boolean,
  workspace?: ILooseWorkspace,
): readonly ILaid[] {
  const out: ILaid[] = [];
  for (let from: number = 0; from < tracks.length;) {
    const { states: [first], span } = tracks[from];
    let to: number = from;
    while (to < tracks.length && (to === from || !tracks[to].jumps) &&
      tracks[to].span === span && rests(tracks[to], first, still, workspace)) ++to;
    if (to > from) {
      const own: readonly ILooseTrack[] = tracks.slice(from, to);
      // Preserve a resting world placement and the terminal local placement on a carrier.
      const last: IKnot = own[own.length - 1].states.at(-1)!;
      const standing: IStored = roundKnot(carried ? last : first, true, workspace);
      const error: number = measureMiss(own, standing, standing, most, workspace);
      if (error <= most) {
        out.push({ start: first.second, end: last.second, step: last.second - first.second, knots: [standing], error });
        from = to;
        continue;
      }
      // A conversion can exceed the allowance even at rest. Subdivide
      // this whole run once instead of retrying every shorter suffix.
      layRun(own, most, out, workspace);
      from = to;
      continue;
    }
    for (++to; to < tracks.length; ++to) {
      const next: ILooseTrack = tracks[to];
      if (next.span !== span || next.jumps || rests(next, next.states[0], still, workspace)) break;
    }
    layRun(tracks.slice(from, to), most, out, workspace);
    from = to;
  }
  return out;
}

/** Cheap rest candidate. The rounded knot still has to pass the interval bound. */
function rests(
  { states, start, end }: ILooseTrack,
  { places: stands }: IKnot,
  still: number,
  workspace?: ILooseWorkspace,
): boolean {
  return states.every(({ places, speeds }) => {
    workspace?.work.debit("operations");
    return speeds.every((speed) => Math.abs(speed) * (end - start) <= still) &&
      places.every((value, k) => Math.abs(value - stands[k]) <= still);
  });
}

/** Split at real rows so a short impact interval never gets resampled on a coarser grid. */
function layRun(tracks: readonly ILooseTrack[], most: number, out: ILaid[], workspace?: ILooseWorkspace): void {
  const firstBlock: number = out.length;
  const cache: WeakMap<IKnot, IStored> = new WeakMap();
  function stored(row: IKnot): IStored {
    let knot: IStored | undefined = cache.get(row);
    if (!knot) cache.set(row, knot = roundKnot(row, false, workspace));
    return knot;
  }
  function lay(own: readonly ILooseTrack[]): void {
    const first: IKnot = own[0].states[0];
    const last: IKnot = own[own.length - 1].states.at(-1)!;
    const start: number = first.second;
    const end: number = last.second;
    if (start === end) return;
    const a: IStored = stored(first);
    const b: IStored = stored(last);
    const finest: boolean = own.length === 1 && own[0].states.length === 2;
    const error: number = measureMiss(own, a, b, finest ? Infinity : most, workspace);
    // An indeterminate residual cannot justify joining source pieces.
    if (!(error <= most) && !finest) {
      if (own.length > 1) {
        const mid: number = own.length >>> 1;
        lay(own.slice(0, mid));
        lay(own.slice(mid));
      } else {
        const [track] = own;
        const mid: number = track.states.length >>> 1;
        const second: number = track.states[mid].second;
        lay([{ ...track, end: second, states: track.states.slice(0, mid + 1) }]);
        lay([{ ...track, start: second, states: track.states.slice(mid) }]);
      }
      return;
    }
    const step: number = end - start;
    const before: ILaid | undefined = out.length > firstBlock ? out.at(-1) : undefined;
    const tail = before?.knots.at(-1);
    // Never move a knot to join two blocks, or lose one side of an impulse.
    if (before && tail && before.end === start && before.step === step &&
      before.start + before.knots.length * step === end &&
      (tail === a || (a.places.every((x, i) => x === tail.places[i]) && a.speeds.every((x, i) => x === tail.speeds[i])))) {
      before.end = end;
      before.knots.push(b);
      before.error = Math.max(before.error, error);
    } else out.push({ start, end, step, knots: [a, b], error });
  }
  lay(tracks);
}

/**
 * Bound the difference from each retained Hermite cubic. At an endpoint the
 * difference controls are d and d +/- h d'/3. Bound both adjacent intervals
 * at once. A repeated second has separate incoming and outgoing controls.
 */
function measureMiss(
  tracks: readonly ILooseTrack[],
  a: IStored,
  b: IStored,
  allowed: number,
  workspace?: ILooseWorkspace,
): number {
  workspace?.work.debit("operations");
  const first: IKnot = tracks[0].states[0];
  const last: IKnot = tracks[tracks.length - 1].states.at(-1)!;
  const h: number = last.second - first.second;
  let error: number = 0;
  for (const { states } of tracks)
    for (let i: number = 0; i < states.length; ++i) {
      workspace?.work.debit("operations");
      const row: IKnot = states[i];
      const { second, places, speeds } = row;
      const third: number = Math.max(
        i > 0 ? second - states[i - 1].second : 0,
        i + 1 < states.length ? states[i + 1].second - second : 0,
      ) / 3;
      // Even a change below the resting threshold must keep the two
      // one-sided states when its velocities differ.
      if (i > 0 && second === states[i - 1].second &&
        (a !== b || speeds.some((rate, k) => rate !== states[i - 1].speeds[k]))) return Infinity;
      if (a !== b && (row === first || row === last)) {
        const knot: IStored = row === first ? a : b;
        error = Math.max(error, (knot.placeError + third * knot.speedError) * (1 + SPARE));
        if (error > allowed) return error;
        continue;
      }
      const u: number = (second - first.second) / h;
      const v: number = 1 - u;
      const blend: number = u * u * (1 + 2 * v);
      const rate: number = 6 * u * v / h;
      for (let at: number = 0; at < places.length; at += 3) {
        workspace?.work.debit("operations");
        let bound: number = 0;
        for (let k: number = at; k < at + 3; ++k) {
          const delta: number = b.places[k] - a.places[k];
          const left: number = a.speeds[k];
          const right: number = b.speeds[k];
          const x: number = a.places[k] + blend * delta + h * u * v * (v * left - u * right);
          const y: number = rate * delta + v * (1 - 3 * u) * left + u * (3 * u - 2) * right;
          // The absolute value and scaled rate terms each cost at most
          // one position, one displacement (6uv/3 <= 1) and both tangents.
          const scale: number = Math.abs(a.places[k]) + Math.abs(delta) + h * (Math.abs(left) + Math.abs(right));
          bound += Math.abs(x - places[k]) + third * Math.abs(y - speeds[k]) + (a === b ? 0 : 2 * SPARE * scale);
        }
        error = Math.max(error, bound * (1 + SPARE));
        if (error > allowed) return error;
      }
    }
  return error;
}
