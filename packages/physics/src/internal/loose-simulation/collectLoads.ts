import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluenceMeasuring } from "../../services/AutoMoviePhysicsInfluenceMeasuring";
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
 */
export function collectLoads(
  one: ILooseCase,
  frames: readonly ILooseFrame[],
): readonly AutoMoviePhysicsInfluenceMeasuring.IApplied[] {
  const { movers, rigids } = one;
  const free: ReadonlySet<number> = new Set(
    rigids.filter(({ link }) => link === 0).map(({ body }) => body),
  );
  const sums: Map<string, { readonly statement: number; readonly body: number; readonly link: number; readonly values: Float64Array }> = new Map();
  for (const [index, { start, end, steps }] of frames.entries()) {
    // Resting frames repeat the steps of their first one, whose seconds make up the whole.
    const whole: number = steps.reduce((sum, { length }) => sum + length, 0);
    for (const { loads, pushes, state, second: own, length } of steps) {
      const second: number = Math.min(end, Math.max(start, own));
      const origins: Map<string, Float64Array> = new Map();
      function add(
        { statement, mover, rigid, force: [x, y, z], moment: [u, v, w] = [
          0, 0, 0,
        ], point }: ILooseLoad,
        part: number,
      ): void {
        if (rigid < 0 && mover < 0) return;
        // While the step was made what comes off at its end still belonged to it.
        if (rigid >= 0 && findRoot(one, rigid, own - length / 2) >= 0) return;
        const { body, link }: { readonly body: number; readonly link: number } = rigid < 0
          ? movers[mover]
          : rigids[rigid];
        if (body < 0 || free.has(body)) return;
        const key: string = `${statement}/${body}/${link}`;
        const sum = sums.get(key) ??
          { statement, body, link, values: new Float64Array(6 * frames.length) };
        sums.set(key, sum);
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
        for (let k: number = 0; k < 6; ++k)
          sum.values[6 * index +
          k] += part * share[k];
      }
      for (const load of loads) add(load, length / whole);
      for (const push of pushes) add(push, 1 / whole);
    }
  }
  const times: Float64Array = Float64Array.from([
    frames[0].start,
    ...frames.map(({ end }) => end),
  ]);
  return [...sums.values()].map(({ statement, body, link, values }) => {
    function write(from: number): IAutoMovieStagedCurve {
      const coefficients: Float64Array = new Float64Array(12 * frames.length);
      for (let frame: number = 0; frame < frames.length; ++frame)
        for (let axis: number = 0; axis < 3; ++axis)
          coefficients[12 * frame + 4 * axis] = values[6 * frame + from + axis];
      return { kind: "place", width: 3, times, coefficients };
    }
    return { statement, body, link, force: write(0), moment: write(3) };
  });
}
