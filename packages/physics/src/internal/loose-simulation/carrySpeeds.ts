import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import { FRAME } from "../influence/FRAME";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCord } from "./ILooseCord";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseState } from "./ILooseState";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";
import { readSpeed } from "./readSpeed";
import { readTies } from "./readTies";

/** What holds a cord at one of its points. */
interface IHolder {
  /** Metres along the cord. */
  readonly way: number;

  /** Frame in motion that carries the point. */
  readonly frame: Float64Array;
}

/**
 * Give what has settled the speed of what holds it, as if both were rigid.
 *
 * A link has that of what carries its joint. A cord has that of the link or the cord that holds
 * it. Between two holders it goes over from the one to the other along its length, and what
 * nothing holds stands.
 *
 * @param moving The request with everything that leads in motion.
 * @param state The state of rest.
 */
export function carrySpeeds(moving: ILooseCase, state: ILooseState, second: number): Pick<ILooseState, "speeds" | "rigids"> {
  const { cords, ties, holds, joints, movers, rigids: bodies, owners } = moving;
  const rigids: Float64Array = state.rigids.slice();
  for (const { child, parent, mover, shift } of joints) {
    const carrier: Float64Array = parent < 0 ? readMover(movers[mover], null, second, "right") : readRigidFrame(moving, rigids, parent, second, shift);
    const at: number = STATE * child;
    const still: Float64Array = rigids.slice(at, at + STATE).fill(0, 7);
    // Where something moves inside the link its centre of mass has a speed of its own.
    const inner: Float64Array = writeRoot(bodies[child].shape, second, still, -1);
    rigids.set(readSpeed(carrier, still).map((value, axis) => value + inner[7 + axis]), at + 7);
    rigids.set(carrier.subarray(FRAME - 3), at + 10);
  }

  const speeds: Float64Array = new Float64Array(state.speeds.length);
  const known: Set<number> = new Set();
  /** The point of an end that carries most of it. */
  function pointOf({ points, weights }: ILooseEnd): number {
    return points[weights.indexOf(Math.max(...weights))];
  }
  /** What carries an end, or `null` for a cord of which nothing is known yet. */
  function frameOf(end: ILooseEnd): Float64Array | null {
    if (end.mover >= 0) return readMover(movers[end.mover], null, second, "right");
    if (end.rigid >= 0) return readRigidFrame(moving, rigids, end.rigid, second, end.shift);
    const point: number = pointOf(end);
    if (!known.has(owners[point])) return null;
    const frame: Float64Array = new Float64Array(FRAME);
    frame.set(state.places.subarray(3 * point, 3 * point + 3), 0);
    frame.set(speeds.subarray(3 * point, 3 * point + 3), 12);
    return frame;
  }
  function listHolders(number: number, ways: readonly number[]): readonly IHolder[] {
    const { first } = cords[number];
    return [
      ...ties.flatMap(({ point, mover }): IHolder[] => (owners[point] === number ? [{ way: ways[point - first], frame: readMover(movers[mover], null, second, "right") }] : [])),
      ...holds.flatMap(({ during, a, b }, hold): IHolder[] => {
        if (state.parted[hold] > 0 || second < during.start || second >= during.end) return [];
        return [[a, b], [b, a]].flatMap(([own, other]): IHolder[] => {
          if (own.points.length === 0 || owners[own.points[0]] !== number || (other.points.length > 0 && owners[other.points[0]] === number)) return [];
          const frame: Float64Array | null = frameOf(other);
          return frame ? [{ way: ways[pointOf(own) - first], frame }] : [];
        });
      }),
    ].sort((a, b) => a.way - b.way);
  }
  function carry({ first, count, cord: { closed } }: ILooseCord, ways: readonly number[], whole: number, holders: readonly IHolder[]): void {
    const last: IHolder = holders[holders.length - 1];
    // A ring goes on behind its end.
    const all: readonly IHolder[] = closed ? [{ ...last, way: last.way - whole }, ...holders, { ...holders[0], way: holders[0].way + whole }] : holders;
    for (let k: number = 0; k < count; ++k) {
      const next: number = all.findIndex(({ way }) => way >= ways[k]);
      const [one, other]: readonly [IHolder, IHolder] = [all[next < 0 ? all.length - 1 : Math.max(0, next - 1)], all[next < 0 ? all.length - 1 : next]];
      const share: number = other.way > one.way ? Math.max(0, (ways[k] - one.way) / (other.way - one.way)) : 0;
      const place: Float64Array = state.places.subarray(3 * (first + k), 3 * (first + k) + 3);
      const [from, to]: readonly (readonly number[])[] = [readSpeed(one.frame, place), readSpeed(other.frame, place)];
      speeds.set(from.map((value, axis) => value + share * (to[axis] - value)), 3 * (first + k));
    }
  }

  const lines: readonly { readonly cord: ILooseCord; readonly ways: readonly number[]; readonly whole: number }[] = cords.map((cord) => {
    const ways: number[] = [0];
    for (let piece: number = 0; piece < cord.pieces; ++piece) ways.push(ways[piece] + state.lengths[cord.start + piece]);
    return { cord, ways, whole: ways[cord.pieces] };
  });
  for (;;) {
    // One more ring of cords around what leads, each with all holders that are known by then.
    const found = lines.flatMap(({ ways }, number) => (known.has(number) ? [] : [{ number, holders: listHolders(number, ways) }])).filter(({ holders }) => holders.length > 0);
    if (found.length === 0) break;
    for (const { number, holders } of found) carry(lines[number].cord, lines[number].ways, lines[number].whole, holders);
    for (const { number } of found) known.add(number);
  }
  readTies(moving, second, "right", state.places, speeds);
  return { speeds, rigids };
}
