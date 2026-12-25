import type { AutoMoviePhysicsLooseGrouping } from "../../services/AutoMoviePhysicsLooseGrouping";
import type { IRoom } from "./IRoom";

/**
 * Tell for each member where it can be.
 *
 * Only a hold that lasts as long as the member is loose bounds it. Over members in between the
 * lengths add up, and the shortest chain counts by Dijkstra's method. Equal-reach holds are
 * intersected symmetrically so the result does not depend on the order of `joins`.
 *
 * @reference Dijkstra, A note on two problems in connexion with graphs,
 *   Numerische Mathematik 1, 1959: shortest-path relaxation for non-negative edge reaches.
 */
export function listRooms(
  members: readonly AutoMoviePhysicsLooseGrouping.IMember[],
  joins: readonly AutoMoviePhysicsLooseGrouping.IJoin[],
): readonly IRoom[] {
  const count: number = members.length;
  const dist: number[] = Array.from({ length: count }, () => Infinity);
  const bounds: (AutoMoviePhysicsLooseGrouping.IBoxes | null)[] = Array.from(
    { length: count },
    () => null,
  );
  const open: Set<number> = new Set();

  function lasts(
    member: number,
    { during }: AutoMoviePhysicsLooseGrouping.IJoin,
  ): boolean {
    return during.start <= members[member]!.during.start &&
      during.end >= members[member]!.during.end;
  }

  function relax(
    member: number,
    source: AutoMoviePhysicsLooseGrouping.IBoxes,
    from: number,
  ): void {
    const reach: number = members[member]!.reach;
    const nextDist: number = from + reach;
    const currentDist: number = dist[member]!;
    const currentBounds: AutoMoviePhysicsLooseGrouping.IBoxes | null = bounds[member]!;
    const candidate: AutoMoviePhysicsLooseGrouping.IBoxes = expandBoxes(source, reach);
    if (nextDist < currentDist) {
      dist[member] = nextDist;
      bounds[member] = candidate;
      open.add(member);
    } else if (nextDist === currentDist && currentBounds !== null) {
      const merged: AutoMoviePhysicsLooseGrouping.IBoxes = intersectBoxes(
        currentBounds,
        candidate,
      );
      if (!sameBoxes(merged, currentBounds)) {
        bounds[member] = merged;
        open.add(member);
      }
    }
  }

  for (const join of joins)
    if (join.to.type === "leader" && lasts(join.member, join))
      relax(join.member, join.to.place, 0);

  while (open.size > 0) {
    let next: number = -1;
    let best: number = Infinity;
    for (const member of open) {
      const d: number = dist[member]!;
      if (d < best || (d === best && (next < 0 || member < next))) {
        best = d;
        next = member;
      }
    }
    if (next < 0) break;
    open.delete(next);
    const source: AutoMoviePhysicsLooseGrouping.IBoxes | null = bounds[next]!;
    if (source === null) break;
    for (const join of joins) {
      if (
        join.to.type !== "member" ||
        (join.member !== next && join.to.member !== next)
      )
        continue;
      const other: number = join.member === next ? join.to.member : join.member;
      // The chain holds the other one only while its own part of it is loose and bounded.
      if (
        lasts(other, join) &&
        lasts(other, { ...join, during: members[next]!.during })
      )
        relax(other, source, dist[next]!);
    }
  }

  return members.map(({ part, during }, index): IRoom => ({
    part,
    during,
    boxes: bounds[index]!,
    wide: 0,
  }));
}

/** Expand every AABB in `boxes` by `reach` metres on each axis. */
function expandBoxes(
  { times, boxes }: AutoMoviePhysicsLooseGrouping.IBoxes,
  reach: number,
): AutoMoviePhysicsLooseGrouping.IBoxes {
  const out: Float64Array = new Float64Array(boxes.length);
  for (let at: number = 0; at < boxes.length; at += 6) {
    out[at] = boxes[at]! - reach;
    out[at + 1] = boxes[at + 1]! - reach;
    out[at + 2] = boxes[at + 2]! - reach;
    out[at + 3] = boxes[at + 3]! + reach;
    out[at + 4] = boxes[at + 4]! + reach;
    out[at + 5] = boxes[at + 5]! + reach;
  }
  return { times, boxes: out };
}

/** Read the box covering `second`, or `null` outside `times`. */
function readBoxAt(
  { times, boxes }: AutoMoviePhysicsLooseGrouping.IBoxes,
  second: number,
): Float64Array | null {
  if (times.length < 2) return null;
  const first: number = times[0]!;
  const last: number = times[times.length - 1]!;
  if (!(second >= first) || second > last)
    return null;
  let low: number = 0;
  let high: number = times.length - 1;
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    const mark: number = times[middle]!;
    if (mark <= second) low = middle;
    else high = middle;
  }
  return boxes.subarray(6 * low, 6 * low + 6);
}

/**
 * Intersect two equal-reach expanded box tracks commutatively over their shared time knots.
 * If two simultaneous holds are disjoint on any axis, fall back symmetrically to their hull
 * so no real contact is dropped.
 */
function intersectBoxes(
  a: AutoMoviePhysicsLooseGrouping.IBoxes,
  b: AutoMoviePhysicsLooseGrouping.IBoxes,
): AutoMoviePhysicsLooseGrouping.IBoxes {
  const raw: number[] = [];
  for (let i: number = 0; i < a.times.length; ++i) raw.push(a.times[i]!);
  for (let i: number = 0; i < b.times.length; ++i) raw.push(b.times[i]!);
  raw.sort((u, v) => u - v);
  const knots: number[] = [];
  let prev: number = Number.NaN;
  for (let i: number = 0; i < raw.length; ++i) {
    const value: number = raw[i]!;
    if (i === 0 || value !== prev) {
      knots.push(value);
      prev = value;
    }
  }
  if (knots.length < 2) return a;
  const times: Float64Array = Float64Array.from(knots);
  const boxes: Float64Array = new Float64Array(6 * (knots.length - 1));
  for (let k: number = 0; k + 1 < knots.length; ++k) {
    const mid: number = 0.5 * (knots[k]! + knots[k + 1]!);
    const fa: Float64Array | null = readBoxAt(a, mid);
    const fb: Float64Array | null = readBoxAt(b, mid);
    const at: number = 6 * k;
    if (fa !== null && fb !== null) {
      const lo0: number = Math.max(fa[0]!, fb[0]!);
      const lo1: number = Math.max(fa[1]!, fb[1]!);
      const lo2: number = Math.max(fa[2]!, fb[2]!);
      const hi0: number = Math.min(fa[3]!, fb[3]!);
      const hi1: number = Math.min(fa[4]!, fb[4]!);
      const hi2: number = Math.min(fa[5]!, fb[5]!);
      if (lo0 <= hi0 && lo1 <= hi1 && lo2 <= hi2) {
        boxes[at] = lo0;
        boxes[at + 1] = lo1;
        boxes[at + 2] = lo2;
        boxes[at + 3] = hi0;
        boxes[at + 4] = hi1;
        boxes[at + 5] = hi2;
      } else {
        boxes[at] = Math.min(fa[0]!, fb[0]!);
        boxes[at + 1] = Math.min(fa[1]!, fb[1]!);
        boxes[at + 2] = Math.min(fa[2]!, fb[2]!);
        boxes[at + 3] = Math.max(fa[3]!, fb[3]!);
        boxes[at + 4] = Math.max(fa[4]!, fb[4]!);
        boxes[at + 5] = Math.max(fa[5]!, fb[5]!);
      }
    } else if (fa !== null) {
      boxes.set(fa, at);
    } else if (fb !== null) {
      boxes.set(fb, at);
    } else {
      boxes[at] = -Infinity;
      boxes[at + 1] = -Infinity;
      boxes[at + 2] = -Infinity;
      boxes[at + 3] = Infinity;
      boxes[at + 4] = Infinity;
      boxes[at + 5] = Infinity;
    }
  }
  return { times, boxes };
}

function sameBoxes(
  a: AutoMoviePhysicsLooseGrouping.IBoxes,
  b: AutoMoviePhysicsLooseGrouping.IBoxes,
): boolean {
  if (a.times.length !== b.times.length || a.boxes.length !== b.boxes.length)
    return false;
  for (let i: number = 0; i < a.times.length; ++i) {
    const at: number = a.times[i]!;
    const bt: number = b.times[i]!;
    if (at !== bt) return false;
  }
  for (let i: number = 0; i < a.boxes.length; ++i) {
    const ab: number = a.boxes[i]!;
    const bb: number = b.boxes[i]!;
    if (ab !== bb) return false;
  }
  return true;
}
