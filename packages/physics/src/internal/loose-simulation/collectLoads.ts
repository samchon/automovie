import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluenceMeasuring } from "../../services/AutoMoviePhysicsInfluenceMeasuring";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseLoad } from "./ILooseLoad";
import { readMover } from "./readMover";

/**
 * Give what each led link receives as a constant force in each frame.
 *
 * It is the momentum that the steps and the impacts of the frame hand over, divided by its
 * time. So a push of a thousandth of a second is not lost, and the sum over time is that of
 * the steps.
 */
export function collectLoads({ movers }: ILooseCase, frames: readonly ILooseFrame[]): readonly AutoMoviePhysicsInfluenceMeasuring.IApplied[] {
  const sums: Map<string, { readonly statement: number; readonly mover: number; readonly values: Float64Array }> = new Map();
  for (const [index, { start, end, steps }] of frames.entries()) {
    // Resting frames repeat the steps of their first one, whose seconds make up the whole.
    const whole: number = steps.reduce((sum, { length }) => sum + length, 0);
    for (const { loads, pushes, second: own, length } of steps) {
      const second: number = Math.min(end, Math.max(start, own));
      const origins: Map<number, Float64Array> = new Map();
      function add({ statement, mover, force: [x, y, z], moment: [u, v, w] = [0, 0, 0], point }: ILooseLoad, part: number): void {
        if (movers[mover].body < 0) return;
        const key: string = `${statement}/${mover}`;
        const sum = sums.get(key) ?? { statement, mover, values: new Float64Array(6 * frames.length) };
        sums.set(key, sum);
        const link: Float64Array = origins.get(mover) ?? readMover(movers[mover], null, second, "left");
        origins.set(mover, link);
        const [a, b, c]: readonly number[] = point.map((one, axis) => one - link[axis]);
        const share: readonly number[] = [x, y, z, u + b * z - c * y, v + c * x - a * z, w + a * y - b * x];
        for (let k: number = 0; k < 6; ++k) sum.values[6 * index + k] += part * share[k];
      }
      for (const load of loads) add(load, length / whole);
      for (const push of pushes) add(push, 1 / whole);
    }
  }
  const times: Float64Array = Float64Array.from([frames[0].start, ...frames.map(({ end }) => end)]);
  return [...sums.values()].map(({ statement, mover, values }) => {
    function write(from: number): IAutoMovieStagedCurve {
      const coefficients: Float64Array = new Float64Array(12 * frames.length);
      for (let frame: number = 0; frame < frames.length; ++frame)
        for (let axis: number = 0; axis < 3; ++axis) coefficients[12 * frame + 4 * axis] = values[6 * frame + from + axis];
      return { kind: "place", width: 3, times, coefficients };
    }
    return { statement, body: movers[mover].body, link: movers[mover].link, force: write(0), moment: write(3) };
  });
}
