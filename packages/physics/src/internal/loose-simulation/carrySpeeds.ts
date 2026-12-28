import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import { FRAME } from "../influence/FRAME";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCord } from "./ILooseCord";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseState } from "./ILooseState";
import { leavesOf } from "./leavesOf";
import { readEnd } from "./readEnd";
import { readMade } from "./readMade";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";
import { readSpeed } from "./readSpeed";
import { readTies } from "./readTies";
import { spotEnd } from "./spotEnd";
import { squared } from "./squared";

/**
 * Give what has settled the speed of what holds it, as if both were rigid.
 *
 * A link has that of what carries its joint. A loose part has that of the link or the loose part that holds
 * it. Between two holders of a cord it goes over from the one to the other along its length. In a sheet
 * or a volume each holder counts by 1 over the square of its distance at rest, so a point that is held goes with
 * what holds it. What nothing holds stands.
 *
 * @param moving The request with everything that leads in motion.
 * @param state The state of rest.
 * @reference Shepard, A two-dimensional interpolation function for irregularly-spaced data, 1968: the weights by distance.
 */
export function carrySpeeds(
  moving: ILooseCase,
  state: ILooseState,
  second: number,
): ICarried {
  const { matters, cords, ties, holds, joints, movers, rigids: bodies, owners, rest } = moving;
  const rigids: Float64Array = state.rigids.slice();
  const led: Map<number, Float64Array> = new Map();
  function frameOfMover(mover: number): Float64Array {
    const frame: Float64Array = led.get(mover) ??
      readMover(movers[mover], null, second, "right");
    led.set(mover, frame);
    return frame;
  }
  for (const { child, parent, mover, shift } of joints) {
    const carrier: Float64Array = parent < 0
      ? frameOfMover(mover)
      : readRigidFrame(moving, rigids, parent, second, shift);
    const at: number = STATE * child;
    const still: Float64Array = rigids.slice(at, at + STATE).fill(0, 7);
    // Where something moves inside the link its centre of mass has a speed of its own.
    const inner: Float64Array = writeRoot(
      bodies[child].shape,
      second,
      still,
      -1,
    );
    rigids.set(
      readSpeed(carrier, still).map((value, axis) => value + inner[7 + axis]),
      at + 7,
    );
    rigids.set(carrier.subarray(FRAME - 3), at + 10);
  }

  const speeds: Float64Array = new Float64Array(state.speeds.length);
  const known: Set<number> = new Set();
  /** The point of an end that carries most of it. */
  function pointOf(
    { points, weights }: Pick<ILooseEnd, "points" | "weights">,
  ): number {
    return points[weights.indexOf(Math.max(...weights))];
  }
  /** What carries an end, or `null` for a loose part of which nothing is known yet. */
  function frameOf(end: ILooseEnd): Float64Array | null {
    if (end.made) {
      // The mean by the shares of what carries it, told at the origin of the world.
      const mean: Float64Array = new Float64Array(FRAME);
      const { parts: { shares } } = readMade(
        readEnd,
        moving,
        { made: end.made, own: end.own },
        state.places,
        rigids,
        second,
      );
      for (const [member, { end: own }] of end.made.members.entries()) {
        const weight: number = shares[member];
        if (weight === 0) continue;
        const frame: Float64Array | null = frameOf(own);
        if (!frame) return null;
        for (const [axis, speed] of readSpeed(frame, [0, 0, 0]).entries())
          mean[12 +
          axis] +=
          weight * speed;
        for (let at: number = 15; at < 18; ++at) mean[at] += weight * frame[at];
      }
      return mean;
    }
    if (end.mover >= 0) return frameOfMover(end.mover);
    if (end.rigid >= 0)
      return readRigidFrame(moving, rigids, end.rigid, second, end.shift);
    const point: number = pointOf(spotEnd(end, second));
    if (!known.has(owners[point])) return null;
    const frame: Float64Array = new Float64Array(FRAME);
    frame.set(state.places.subarray(3 * point, 3 * point + 3), 0);
    frame.set(speeds.subarray(3 * point, 3 * point + 3), 12);
    return frame;
  }
  // Index ties and active holds by target matter once, then propagate wave by wave via dependents.
  const tiesByMatter: { readonly point: number; readonly mover: number }[][] = Array.from(
    { length: matters.length },
    () => [],
  );
  for (let i: number = 0; i < ties.length; ++i) {
    const tie = ties[i]!;
    tiesByMatter[owners[tie.point]!]!.push(tie);
  }
  interface IMatterHold {
    readonly own: ILooseEnd;
    readonly other: ILooseEnd;
  }
  const holdsByMatter: IMatterHold[][] = Array.from({ length: matters.length }, () => []);
  const dependents: Set<number>[] = Array.from({ length: matters.length }, () => new Set<number>());
  const initialCandidates: Set<number> = new Set();
  for (let number: number = 0; number < matters.length; ++number)
    if (tiesByMatter[number]!.length > 0) initialCandidates.add(number);
  for (let hold: number = 0; hold < holds.length; ++hold) {
    const { during, a, b } = holds[hold]!;
    if (state.parted[hold]! > 0 || second < during.start || second >= during.end)
      continue;
    const pairs: readonly (readonly [ILooseEnd, ILooseEnd])[] = [[a, b], [b, a]];
    for (let p: number = 0; p < 2; ++p) {
      const [end, other] = pairs[p]!;
      // Separate placement leaves (used for self-exclusion and reactive wakeups) from
      // borne leaves (used to decide whether a non-composed end already has a carrier on wave 0).
      // Composed (`made`) ends are evaluated once on wave 0 because rules such as `aimed`
      // can assign zero share to untied loose targets and may also report placement doubts.
      const otherAllLeaves = leavesOf(other, false);
      const otherAllMatters: Set<number> = new Set();
      for (let l: number = 0; l < otherAllLeaves.length; ++l) {
        const pts = otherAllLeaves[l]!.points;
        if (pts.length > 0) otherAllMatters.add(owners[pts[0]!]!);
      }
      const otherBorneLeaves = leavesOf(other, true);
      const otherBorneMatters: Set<number> = new Set();
      for (let l: number = 0; l < otherBorneLeaves.length; ++l) {
        const pts = otherBorneLeaves[l]!.points;
        if (pts.length > 0) otherBorneMatters.add(owners[pts[0]!]!);
      }
      const endLeaves = leavesOf(end, true);
      for (let l: number = 0; l < endLeaves.length; ++l) {
        const own = endLeaves[l]!;
        if (own.points.length === 0) continue;
        const target: number = owners[own.points[0]!]!;
        if (otherAllMatters.has(target)) continue;
        holdsByMatter[target]!.push({ own, other });
        if (other.made !== undefined || otherBorneMatters.size === 0)
          initialCandidates.add(target);
        for (const dep of otherAllMatters) dependents[dep]!.add(target);
      }
    }
  }
  function listHolders(number: number): readonly IHolder[] {
    const result: IHolder[] = [];
    const ownTies = tiesByMatter[number]!;
    for (let i: number = 0; i < ownTies.length; ++i) {
      const { point, mover } = ownTies[i]!;
      result.push({ points: [point], weights: [1], frame: frameOfMover(mover) });
    }
    const ownHolds = holdsByMatter[number]!;
    for (let i: number = 0; i < ownHolds.length; ++i) {
      const { own, other } = ownHolds[i]!;
      const frame: Float64Array | null = frameOf(other);
      if (!frame) continue;
      const { points, weights } = spotEnd(own, second);
      result.push({ points, weights, frame });
    }
    return result;
  }
  function carryCord(
    { first, count, start, pieces, cord: { closed } }: ILooseCord,
    holders: readonly IHolder[],
  ): void {
    /** Metres along the cord to each of its points. */
    const ways: number[] = [0];
    for (let piece: number = 0; piece < pieces; ++piece)
      ways.push(ways[piece] + state.lengths[start + piece]);
    const whole: number = ways[pieces];
    const seats = holders.map((holder) => ({ way: ways[pointOf(holder) - first], frame: holder.frame })).sort(
      (a, b) => a.way - b.way,
    );
    const last = seats[seats.length - 1];
    // A ring goes on behind its end.
    const all = closed
      ? [
          { ...last, way: last.way - whole },
          ...seats,
          { ...seats[0], way: seats[0].way + whole },
        ]
      : seats;
    for (let k: number = 0; k < count; ++k) {
      const next: number = all.findIndex(({ way }) => way >= ways[k]);
      const [one, other] = [
        all[next < 0 ? all.length - 1 : Math.max(0, next - 1)],
        all[next < 0 ? all.length - 1 : next],
      ];
      const share: number = other.way > one.way
        ? Math.max(0, (ways[k] - one.way) / (other.way - one.way))
        : 0;
      const place: Float64Array = state.places.subarray(
        3 * (first + k),
        3 * (first + k) + 3,
      );
      const [from, to]: readonly (readonly number[])[] = [
        readSpeed(one.frame, place),
        readSpeed(other.frame, place),
      ];
      speeds.set(
        from.map((value, axis) => value + share * (to[axis] - value)),
        3 * (first + k),
      );
    }
  }
  function carryMesh(
    { first, count }: ILooseMatter,
    holders: readonly IHolder[],
  ): void {
    const seats = holders.map(({ points, weights, frame }) => ({
      frame,
      at: [0, 1, 2].map((axis) =>
        points.reduce(
          (sum, point, k) => sum + weights[k] * rest[3 * point + axis],
          0,
        ),
      ),
    }));
    for (let point: number = first; point < first + count; ++point) {
      const squares: readonly number[] = seats.map(
        ({ at }) => squared(at[0] - rest[3 * point]) + squared(at[1] - rest[3 * point + 1]) + squared(at[2] - rest[3 * point + 2]),
      );
      // Of a point that is held itself only what holds it counts.
      const held: boolean = squares.includes(0);
      // Many points sit on one link, whose speed at a place has to be read once.
      const shares: Map<Float64Array, number> = new Map();
      let whole: number = 0;
      for (const [seat, square] of squares.entries()) {
        const share: number = held ? Number(square === 0) : 1 / square;
        if (share === 0) continue;
        shares.set(
          seats[seat].frame,
          (shares.get(seats[seat].frame) ?? 0) + share,
        );
        whole += share;
      }
      const place: Float64Array = state.places.subarray(
        3 * point,
        3 * point + 3,
      );
      for (const [frame, share] of shares)
        for (
        const [axis, speed] of
        readSpeed(frame, place).entries()
      )
        speeds[3 * point +
        axis] +=
        (share /
        whole) * speed;
    }
  }

  let frontier: number[] = [...initialCandidates].sort((a, b) => a - b);
  while (frontier.length > 0) {
    // One more ring of parts around what leads, each with all holders that are known by then.
    const found: { readonly number: number; readonly holders: readonly IHolder[] }[] = [];
    for (let i: number = 0; i < frontier.length; ++i) {
      const number: number = frontier[i]!;
      if (known.has(number)) continue;
      const holders: readonly IHolder[] = listHolders(number);
      if (holders.length > 0) found.push({ number, holders });
    }
    if (found.length === 0) break;
    for (let i: number = 0; i < found.length; ++i) {
      const { number, holders } = found[i]!;
      if (number < cords.length) carryCord(cords[number]!, holders);
      else carryMesh(matters[number]!, holders);
    }
    const next: Set<number> = new Set();
    for (let i: number = 0; i < found.length; ++i) {
      const number: number = found[i]!.number;
      known.add(number);
      for (const dep of dependents[number]!)
        if (!known.has(dep)) next.add(dep);
    }
    frontier = [...next].sort((a, b) => a - b);
  }
  readTies(moving, second, "right", state.places, speeds);
  return { speeds, rigids, held: known };
}

interface ICarried extends Pick<ILooseState, "speeds" | "rigids"> {
  /** Numbers of the loose parts that something holds. */
  readonly held: ReadonlySet<number>;
}

/** What holds a loose part at some of its points. */
interface IHolder extends Pick<ILooseEnd, "points" | "weights"> {
  /** Frame in motion that carries them. */
  readonly frame: Float64Array;
}
