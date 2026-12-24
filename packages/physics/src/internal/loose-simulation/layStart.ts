import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import { readPoint } from "../influence/readPoint";
import { turnVector } from "../influence/turnVector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { createUpright } from "./createUpright";
import { layArc } from "./layArc";
import { layJoints } from "./layJoints";
import { readEnd } from "./readEnd";
import { readRootFrame } from "./readRootFrame";
import { readTies } from "./readTies";

/**
 * Lay everything where it begins before it comes to rest.
 *
 * The links behind loose joints hang at the rest values of their coordinates. A free body has
 * no place that follows from anything, so it stands at the origin of the world, which is told.
 *
 * A cord lies as its rest shape is carried by the root of its body. If what holds it at that
 * second is elsewhere, each part between two holds hangs in two straight halves that are as
 * long as it is, and what is behind the last hold keeps its shape. One that resists a bend hangs
 * in an arc of a circle, because two halves folded on each other have no side to which they could
 * spread. Only the place of rest is wanted. A cord without a resistance to a bend has a single one.
 * A stiff one that is pressed has several, and gets that on the side of the weight, which is told.
 */
export function layStart(one: ILooseCase, second: number): Pick<ILooseState, "places" | "speeds" | "rigids" | "turns"> {
  const { report, cords, props: { bodies, gravity }, masses, holds, lengths, rest: shape, distance, groups, joints, coordinates } = one;
  const turns: Float64Array = new Float64Array(coordinates);
  for (const { first, freedoms } of joints) turns.set(freedoms.map(({ rest }) => rest), first);
  const rigids: Float64Array = new Float64Array(STATE * one.rigids.length);
  for (const { first, joints: hinges, part: { body } } of groups) {
    if (hinges > 0) continue;
    report.tell("missing", body, "the state at the begin", `Body ${body} is free, and nothing tells where it is at second ${second}. It is put upright at the origin of the world.`, "Give its state at the begin.");
    const root: Float64Array = new Float64Array(STATE);
    root[6] = 1;
    rigids.set(writeRoot(one.rigids[first].shape, second, root, -1), STATE * first);
  }
  layJoints(one, turns, rigids, second);

  const places: Float64Array = new Float64Array(3 * masses.length);
  for (const { index, cord, first, count } of cords) {
    const { body } = bodies[index];
    const root: Float64Array | null = readRootFrame(one, index, rigids, second, "right");
    if (!root)
      report.tell("missing", body, "the movement of the root in the world", `Cord "${cord.id}" begins as body ${body} carries it, and the root of that body is not given in the world. It is laid as if that root stood upright at the origin.`, "Give the root in the world, or the state at the begin.");
    const frame: Float64Array = root ?? createUpright();
    for (let point: number = 0; point < count; ++point)
      places.set(readPoint(frame, 0, { x: shape[3 * (first + point)], y: shape[3 * (first + point) + 1], z: shape[3 * (first + point) + 2] }), 3 * (first + point));
  }
  const laid: Float64Array = places.slice();
  readTies(one, second, "right", laid, null);
  const spots: Map<number, readonly number[]> = new Map(one.ties.map(({ point }) => [point, [...laid.subarray(3 * point, 3 * point + 3)]]));
  for (const { during, a, b } of holds) {
    if (second < during.start || second >= during.end) continue;
    const [loose, firm] = a.points.length > 0 ? [a, b] : [b, a];
    if (firm.points.length > 0 || loose.points.length !== 1 || spots.has(loose.points[0])) continue;
    const { place, frame } = readEnd(one, firm, places, rigids, second);
    // What lies beside the point is taken to stand in the axes of what holds it.
    const offset = loose.site?.offset;
    const beside: readonly number[] = offset && frame ? turnVector(frame, offset, 1) : [0, 0, 0];
    spots.set(loose.points[0], place.map((value, axis) => value - beside[axis]));
  }

  for (const { index, first, count, start, cord } of cords) {
    const own: readonly number[] = Array.from({ length: count }, (_, point) => first + point).filter((point) => spots.has(point));
    function miss(point: number): number {
      return Math.sqrt([0, 1, 2].reduce((sum, axis) => sum + (spots.get(point)![axis] - places[3 * point + axis]) ** 2, 0));
    }
    if (own.length === 0 || Math.max(...own.map(miss)) <= distance) {
      for (const point of own) places.set(spots.get(point)!, 3 * point);
      continue;
    }
    function shift(from: number, to: number, by: number): void {
      const move: readonly number[] = [0, 1, 2].map((axis) => spots.get(by)![axis] - places[3 * by + axis]);
      for (let point: number = from; point < to; ++point) if (point !== by) for (let axis: number = 0; axis < 3; ++axis) places[3 * point + axis] += move[axis];
    }
    if (!cord.closed) {
      shift(first, own[0], own[0]);
      shift(own[own.length - 1] + 1, first + count, own[own.length - 1]);
    }
    const legs: readonly (readonly [number, number])[] = own.flatMap((from, k) =>
      (k + 1 < own.length ? [[from, own[k + 1]] as const] : cord.closed ? [[from, own[0] + count] as const] : []));
    for (const [from, to] of legs) {
      const [a, b]: readonly (readonly number[])[] = [spots.get(from)!, spots.get(first + ((to - first) % count))!];
      const chord: readonly number[] = a.map((value, axis) => b[axis] - value);
      const apart: number = Math.sqrt(chord[0] ** 2 + chord[1] ** 2 + chord[2] ** 2);
      let whole: number = 0;
      for (let point: number = from; point < to; ++point) whole += lengths[start + ((point - first) % count)];
      const deep: number = Math.sqrt(Math.max(0, whole * whole - apart * apart)) / 2;
      const down: readonly number[] = sag(chord, apart, [gravity.x, gravity.y, gravity.z]);
      const arc = cord.bend > 0 ? layArc(whole, apart) : null;
      if (arc && deep > distance && to < from + count)
        report.tell("missing", [bodies[index].body, to - from], "a state at the begin, where several rests are possible", `Cord "${cord.id}" of body ${bodies[index].body} resists a bend, and between points ${from - first} and ${(to - first) % count} it is ${whole - apart} metres longer than its holds are apart. It may rest on more than one side. That to which the weight pulls is taken, or any where the weight pulls along it.`, "Give the state at the begin on the side that is wanted.");
      const ahead: readonly number[] = apart > 0 ? chord.map((one) => one / apart) : sag(down, 1, [0, 0, 0]);
      let way: number = 0;
      for (let point: number = from; point < to; ++point) {
        const share: number = way / whole;
        const [along, low]: readonly [number, number] = arc ? arc(way) : [share * apart, 2 * Math.min(share, 1 - share) * deep];
        for (let axis: number = 0; axis < 3; ++axis) places[3 * (first + ((point - first) % count)) + axis] = a[axis] + along * ahead[axis] + low * down[axis];
        way += lengths[start + ((point - first) % count)];
      }
    }
    for (const point of own) places.set(spots.get(point)!, 3 * point);
  }
  return { places, speeds: new Float64Array(places.length), rigids, turns };
}

/** Unit direction across a chord into which a slack cord hangs: that of the weight, else any. */
function sag(chord: readonly number[], apart: number, gravity: readonly number[]): readonly number[] {
  const along: readonly number[] = apart > 0 ? chord.map((one) => one / apart) : [0, 0, 0];
  const axes: readonly (readonly number[])[] = [gravity, [1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (const axis of axes) {
    const size: number = Math.sqrt(axis[0] ** 2 + axis[1] ** 2 + axis[2] ** 2);
    if (size === 0) continue;
    const lies: number = (axis[0] * along[0] + axis[1] * along[1] + axis[2] * along[2]) / size;
    const across: readonly number[] = axis.map((one, k) => one / size - lies * along[k]);
    const wide: number = Math.sqrt(across[0] ** 2 + across[1] ** 2 + across[2] ** 2);
    // One of the three axes lies at least 54 degrees off any chord.
    if (wide > 1 / 2) return across.map((one) => one / wide);
  }
  return [0, -1, 0];
}
