import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import { readSliding } from "../impact/readSliding";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlightWay } from "./IFlightWay";
import type { ISystem } from "./ISystem";
import { STATE } from "./STATE";
import { integrateSystem } from "./integrateSystem";
import { preparePatch } from "./preparePatch";
import { writeRoot } from "./writeRoot";

/** Longest step beside forces that change by themselves, seconds. A gust is longer. */
const GUST: number = 1 / 64;

/**
 * Follow a ball on an even surface at rest until what it does changes.
 *
 * While it slides, friction acts against its slip with its full share and turns the ball
 * until the slip is gone. Then the friction is what keeps it so, and the push of the
 * surface that lies ahead of the touch slows it. On an even floor each of these is one
 * constant rate, so one step holds all of it and ends exactly where the kind changes.
 *
 * What slides or spins has the friction of a touch in motion. What keeps a roll has that of one at
 * rest, because the lowest point of a ball that rolls stands still.
 *
 * @param touch Where it lies on which solid.
 * @returns The movement with what it does, and whether it ends because the ball leaves the
 *   surface, or `null` when the steps are used up.
 * @reference pooltool b0d23067c9eb (Apache-2.0), pooltool/physics/evolve/__init__.py: the kinds
 *   and their order. The laws are written anew for a slope and for forces;
 *   https://github.com/ekiefl/pooltool
 */
export function followSurface(
  { body, mass, ball, gravity, outside, solids, distance, angle }: IFlightCase,
  touch: IFlightTouch,
  state: Float64Array,
  end: number,
): { readonly way: IFlightWay; readonly kind: AutoMoviePhysicsFlight.IStretch["kind"]; readonly lifts: boolean } | null {
  const { second: start, normal: [nx, ny, nz], solid } = touch;
  const { response, rolling } = solids[solid];
  const known = response as AutoMoviePhysicsImpact.IResponse;
  const { friction } = known;
  const sliding: number = readSliding(known);
  const radius: number = ball!;
  const wide: (press: number) => number = preparePatch(known, radius);
  const shape: Float64Array = new Float64Array(15);
  body.read(start, shape);
  const inertia: number = shape[6];
  const size = (one: ArrayLike<number>): number => Math.sqrt(
    one[0] * one[0] + one[1] * one[1] + one[2] * one[2],
  );
  const flat = (one: ArrayLike<number>): [number, number, number] => {
    const over: number = one[0] * nx + one[1] * ny + one[2] * nz;
    return [one[0] - over * nx, one[1] - over * ny, one[2] - over * nz];
  };
  const cross = (
    a: ArrayLike<number>,
    b: ArrayLike<number>,
  ): [number, number, number] =>
    [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  const force: Float64Array = new Float64Array(6);
  const carried: Float64Array = new Float64Array(36);

  function grip(second: number, now: Float64Array): IGrip {
    let sum: readonly number[] = [
      mass * gravity.x,
      mass * gravity.y,
      mass * gravity.z,
    ];
    let moment: [number, number, number] = [0, 0, 0];
    let heavy: number = mass;
    if (outside) {
      const root: Float64Array = writeRoot(body, second, now, 1);
      outside.read(second, root, force);
      outside.carried(second, root, carried);
      heavy += carried[0];
      sum = sum.map((one, axis) => one + force[axis]);
      const arm: readonly number[] = [
        root[0] - now[0],
        root[1] - now[1],
        root[2] - now[2],
      ];
      moment =
        cross(arm, force).map((one, axis) => one + force[3 + axis]) as [number, number, number];
    }
    const [x, y, z] = flat(now.subarray(7, 10));
    const [a, b, c] = cross(now.subarray(10, 13), [
      -radius * nx,
      -radius * ny,
      -radius * nz,
    ]);
    return {
      press: -(sum[0] * nx + sum[1] * ny + sum[2] * nz),
      pull: flat(sum),
      moment,
      heavy,
      slip: [x + a, y + b, z + c],
    };
  }
  /** The friction that keeps the lowest point still, with the moment that slows a roll. */
  function hold(
    { press, pull, moment, heavy }: IGrip,
    way: readonly number[],
  ): { readonly friction: [number, number, number]; readonly moment: [number, number, number] } {
    const drag: readonly number[] = cross([nx, ny, nz], way).map(
      (one) => -press * rolling * one,
    );
    const whole: readonly number[] = moment.map(
      (one, axis) => one + drag[axis],
    );
    const turned: readonly number[] = cross(whole, [
      -radius * nx,
      -radius * ny,
      -radius * nz,
    ]);
    const share: number = 1 / heavy + (radius * radius) / inertia;
    return {
      friction: flat(
        pull.map((one, axis) => -(one / heavy + turned[axis] / inertia) / share),
      ),
      moment: whole as [number, number, number],
    };
  }

  const first: IGrip = grip(start, state);
  // A speed that shifts the place by less than the error over all that is left is none.
  const still: number = distance / (end - start);
  const speed: readonly number[] = flat(state.subarray(7, 10));
  let direction: readonly number[] = size(first.slip) > still
    ? first.slip.map((one) => one / size(first.slip))
    : [0, 0, 0];
  let kind: AutoMoviePhysicsFlight.IStretch["kind"] = "slides";
  let course: readonly number[] = size(speed) > still
    ? speed.map((one) => one / size(speed))
    : [0, 0, 0];
  if (size(direction) === 0) {
    const rests: boolean = size(course) === 0 &&
      size(first.pull) * radius <= first.press * rolling;
    if (!rests && size(course) === 0)
      course = first.pull.map((one) => one / size(first.pull));
    const { friction: needed } = hold(first, rests ? [0, 0, 0] : course);
    if (rests)
      kind =
        Math.abs(state[10] * nx + state[11] * ny + state[12] * nz) * radius > still ? "spins" : "rests";
    else if (size(needed) <= friction * first.press) kind = "rolls";
    else direction = needed.map((one) => -one / size(needed));
  }

  const path: ISystem.IPath = integrateSystem({
    start, end, knots: outside?.jumps ?? [],
    state: ((): Float64Array => {
      // What is left of a slip or a speed below that bound is taken away.
      const own: Float64Array = state.slice();
      const over: number = own[7] * nx + own[8] * ny + own[9] * nz;
      for (const [axis, one] of [nx, ny, nz].entries())
        own[7 + axis] -= over * one;
      if (kind === "rests" || kind === "spins") {
        const twist: number = kind === "rests" ? 0 : own[10] * nx + own[11] * ny + own[12] * nz;
        own.set([0, 0, 0, twist * nx, twist * ny, twist * nz], 7);
      } else if (kind === "rolls") {
        const twist: number = own[10] * nx + own[11] * ny + own[12] * nz;
        const roll: readonly number[] = cross([nx, ny, nz], own.subarray(7, 10));
        own.set(roll.map((one, axis) => one / radius + twist * [nx, ny, nz][axis]), 10);
      }
      return own;
    })(),
    rate: (second, now, out): void => {
      const held: IGrip = grip(second, now);
      const [x, y, z, w, a, b, c]: readonly number[] = [now[3], now[4], now[5], now[6], now[10], now[11], now[12]];
      out.fill(0);
      out.set([(a * w + b * z - c * y) / 2, (b * w + c * x - a * z) / 2, (c * w + a * y - b * x) / 2, -(a * x + b * y + c * z) / 2], 3);
      const twist: number = a * nx + b * ny + c * nz;
      // A touch with a known firmness is a disk, whose friction brakes a spin about the normal.
      const patch: number = (2 / 3) * sliding * held.press * wide(held.press);
      const brake: number = twist === 0 ? 0 : (-Math.sign(twist) * patch) / inertia;
      if (kind === "rests" || kind === "spins")
        return void out.set([brake * nx, brake * ny, brake * nz], 10);
      let [grasp, turn]: [readonly number[], readonly number[]] = [[0, 0, 0], held.moment];
      if (kind === "slides") {
        const length: number = size(held.slip);
        if (length > still) direction = held.slip.map((one) => one / length);
        grasp = direction.map((one) => -sliding * held.press * one);
      } else {
        const own: readonly number[] = flat(now.subarray(7, 10));
        const length: number = size(own);
        if (length > still) course = own.map((one) => one / length);
        ({ friction: grasp, moment: turn } = hold(held, course));
      }
      const lever: readonly number[] = cross([-radius * nx, -radius * ny, -radius * nz], grasp);
      out.set(now.subarray(7, 10), 0);
      out.set(held.pull.map((one, axis) => (one + grasp[axis]) / held.heavy), 7);
      out.set(lever.map((one, axis) => (one + turn[axis]) / inertia + brake * [nx, ny, nz][axis]), 10);
    },
    error: (miss, seconds): number => {
      const span: number = end - start;
      const part = (at: number, count: number): number => size([...miss.subarray(at, at + count), 0, 0].slice(0, 3)) + (count > 3 ? Math.abs(miss[at + 3]) : 0);
      return Math.max(part(0, 3) / distance, (2 * part(3, 4)) / angle, (part(7, 3) * span) / distance, (part(10, 3) * span) / angle) * (span / seconds);
    },
    limit: (second, now, rate): number => {
      const held: IGrip = grip(second, now);
      const most: number = outside ? GUST : Infinity;
      if (held.press <= 0) return 0;
      const until = (
        value: readonly number[],
        change: ArrayLike<number>,
      ): number => {
        const length: number = size(value);
        const loss: number = -value.reduce((sum, one, axis) => sum + one * change[axis], 0) / length;
        return length <= still ? 0 : loss > 0 ? Math.min(most, length / loss) : most;
      };
      const pace: Float64Array = rate.subarray(7, 10);
      if (kind === "slides") {
        const [a, b, c] = cross(rate.subarray(10, 13), [-radius * nx, -radius * ny, -radius * nz]);
        if (second === start && size(held.slip) <= still)
          return most === Infinity ? end - start : most;
        return until(held.slip, [pace[0] + a, pace[1] + b, pace[2] + c]);
      }
      if (kind === "rolls") {
        if (
          second > start && size(hold(held, course).friction) > friction * held.press
        )
          return 0;
        const own: readonly number[] = flat(now.subarray(7, 10));
        if (size(own) <= still)
          return second === start && size(pace) > 0 ? most : 0;
        return size(held.pull) * radius <= held.press * rolling ? until(own, pace) : most;
      }
      if (size(held.pull) * radius > held.press * rolling) return 0;
      const twist: number = now[10] * nx + now[11] * ny + now[12] * nz;
      const loss: number = -Math.sign(twist) * (rate[10] * nx + rate[11] * ny + rate[12] * nz);
      if (kind === "spins" && Math.abs(twist) * radius <= still) return 0;
      return kind === "spins" && loss > 0 ? Math.min(most, Math.abs(twist) / loss) : most;
    },
  });
  if (!path.done) return null;
  const own: Float64Array = new Float64Array(STATE);
  path.read(path.end, own);
  return {
    kind,
    lifts: grip(path.end, own).press <= 0,
    way: {
      start,
      end: path.end,
      knots: outside?.jumps ?? [],
      read: (second, out): void => {
        path.read(second, own);
        const length: number = Math.sqrt(
          own[3] ** 2 + own[4] ** 2 + own[5] ** 2 + own[6] ** 2,
        );
        for (let k: number = 3; k < 7; ++k) own[k] /= length;
        out.set(own);
      },
    },
  };
}

/** What acts on a ball on a surface. */
interface IGrip {
  /** Push of the surface, newtons. Below 0 the ball lifts off. */
  readonly press: number;

  /** Forces along the surface without friction, and the moment beside them. */
  readonly pull: readonly [number, number, number];
  readonly moment: readonly [number, number, number];

  /** Its mass with that of the fluid that moves along. */
  readonly heavy: number;

  /** Speed of its lowest point along the surface. */
  readonly slip: readonly [number, number, number];
}
