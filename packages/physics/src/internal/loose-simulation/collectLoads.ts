import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseLoad } from "./ILooseLoad";
import { findRoot } from "./findRoot";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";

/**
 * Give what each link of a led body receives as a constant force in each frame.
 *
 * Its loose links belong to it. So what one of them gets from outside is told at that link, and what
 * their joints hand on inside of the body is not told: who asks for the balance of the body counts
 * the mass of all its links. A link that came off belongs to it no more, and neither does what hangs on it.
 *
 * It is the momentum that the steps and the impacts of the frame hand over, divided by its
 * time. So a push of a thousandth of a second is not lost, and the sum over time is that of
 * the steps.
 *
 * Beside it stands how hard each body is pushed at most by all of it together.
 */
export function collectLoads(
  one: ILooseCase,
  frames: readonly Pick<ILooseFrame, "start" | "end" | "steps">[],
): Pick<AutoMoviePhysicsLooseSimulation.ISimulated, "loads" | "pushed"> {
  const { movers, rigids } = one;
  let branches: ReturnType<typeof findRoot> | undefined;
  const free: ReadonlySet<number> = new Set(
    rigids.filter(({ link }) => link === 0).map(({ body }) => body),
  );
  const sums: Map<string, ISum> = new Map();
  const wholes: Map<number, Float64Array> = new Map();
  for (const [index, { start, end, steps }] of frames.entries()) {
    // Resting frames repeat the steps of their first one, whose seconds make up the whole.
    const whole: number = steps.reduce((sum, { length }) => sum + length, 0);
    /** Where the first push of the frame meets each body. The moment of all of them is that about this place. */
    const places: Map<number, readonly [number, number, number]> = new Map();
    for (
      const { loads, pushes, state, second: own, length, loadLength, meshLoadStart } of
      steps
    ) {
      const second: number = Math.min(end, Math.max(start, own));
      const origins: Map<string, Float64Array> = new Map();
      function add(
        { statement, mover, rigid, force: [x, y, z], moment: [u, v, w] = [
          0, 0, 0,
        ], point }: ILooseLoad,
        part: number,
        impact: boolean = false,
      ): void {
        if (rigid < 0 && mover < 0) return;
        // While the step was made what comes off at its end still belonged to it.
        if (rigid >= 0) {
          branches ??= findRoot(one);
          if (!branches.led(rigid, own - length / 2)) return;
        }
        const { body, link }: { readonly body: number; readonly link: number } = rigid < 0
          ? movers[mover]
          : rigids[rigid];
        if (body < 0 || free.has(body)) return;
        const key: string = `${statement}/${body}/${link}`;
        const sum: ISum = sums.get(key) ??
          { statement, body, link, values: new Float64Array(6 * frames.length), impulses: [] };
        sums.set(key, sum);
        // An average preserves momentum but loses the instant at which velocity changed.
        if (impact)
          sum.impulses.push({ frame: index, second, impulse: { x, y, z } });
        const name: string = `${body}/${link}`;
        const origin: Float64Array = origins.get(name) ??
          (rigid < 0 ? readMover(movers[mover], null, second, "left") : readRigidFrame(one, state.rigids, rigid, second, -1, "left"));
        origins.set(name, origin);
        const [a, b, c]: readonly number[] = point.map(
          (value, axis) => value - origin[axis],
        );
        const share: readonly number[] = [
          x,
          y,
          z,
          u + b * z - c * y,
          v + c * x - a * z,
          w + a * y - b * x,
        ];
        const all: Float64Array = wholes.get(body) ??
          new Float64Array(6 * frames.length);
        wholes.set(body, all);
        const place: readonly [number, number, number] = places.get(body) ??
          point;
        places.set(body, place);
        const [p, q, r]: readonly number[] = point.map(
          (value, axis) => value - place[axis],
        );
        const common: readonly number[] = [
          x,
          y,
          z,
          u + q * z - r * y,
          v + r * x - p * z,
          w + p * y - q * x,
        ];
        for (let k: number = 0; k < 6; ++k) {
          sum.values[6 * index + k] += part * share[k];
          all[6 * index + k] += part * common[k];
        }
      }
      const rigidWeight: number = (loadLength ?? length) / whole;
      const meshWeight: number = length / whole;
      const meshFrom: number = meshLoadStart ?? loads.length;
      for (let i: number = 0; i < loads.length; ++i)
        add(loads[i]!, i < meshFrom ? rigidWeight : meshWeight);
      for (const push of pushes) add(push, 1 / whole, true);
    }
  }
  const times: Float64Array = Float64Array.from([
    frames[0].start,
    ...frames.map(({ end }) => end),
  ]);
  const pushed = [...wholes].sort(([a], [b]) => a - b).map(([body, values]) => {
    const most = (from: number): number =>
      frames.reduce((greatest, _, frame) => {
        const [x, y, z] = values.subarray(6 * frame + from);
        return Math.max(greatest, Math.sqrt(x * x + y * y + z * z));
      }, 0);
    return { body, force: most(0), moment: most(3) };
  });
  const loads = [...sums.values()].map((
    { statement, body, link, values, impulses },
  ) => {
    function write(from: number): IAutoMovieStagedCurve {
      const coefficients: Float64Array = new Float64Array(12 * frames.length);
      for (let frame: number = 0; frame < frames.length; ++frame)
        for (let axis: number = 0; axis < 3; ++axis)
          coefficients[12 * frame + 4 * axis] = values[6 * frame + from + axis];
      return { kind: "place", width: 3, times, coefficients };
    }
    return { statement, body, link, force: write(0), moment: write(3), impulses };
  });
  return { loads, pushed };
}

interface ISum {
  readonly statement: number;
  readonly body: number;
  readonly link: number;
  readonly values: Float64Array;
  readonly impulses: AutoMoviePhysicsLooseSimulation.IImpulse[];
}
