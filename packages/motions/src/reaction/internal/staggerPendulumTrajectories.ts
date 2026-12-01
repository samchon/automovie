import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { StaggerPendulum } from "./StaggerPendulum";
import type { staggerRecover } from "./staggerRecover";
import { prepareStaggerTransfer } from "./staggerTransfer";

/*
 * Prepare the readers of the pendulum's held-pressure spans at action-local
 * seconds.
 * Parameter phases: The pendulum's spans, in the order it integrated them, their
 * starts nondecreasing.
 * Parameter w: The pendulum frequency, radians per second.
 * Parameter centre: The entry centre, world metres.
 * Returns: Readers of travel, pressure and extrapolation.
 */
export function prepareStaggerPendulumTrajectories(
  phases: readonly staggerRecover.IPhase[],
  w: number,
  centre: IAutoMovieVector3,
): staggerRecover.ITrajectories {
  // A weight shift's closed form up to its span's end (`staggerTransfer`), then
  // the held pressure at its end; a held span in closed form throughout.
  const spans: readonly IStaggerPendulumTrajectoriesSpan[] = phases.map(
    (phase: staggerRecover.IPhase): IStaggerPendulumTrajectoriesSpan => {
      if (phase.to === undefined || phase.duration === undefined)
        return { phase, held: phase };
      const transfer: ReturnType<typeof prepareStaggerTransfer> =
        prepareStaggerTransfer(phase, phase.to, phase.duration, w);
      return {
        phase,
        transfer,
        duration: phase.duration,
        held: transfer(phase.duration),
      };
    },
  );

  // The last span whose start is at or before the second: the spans' starts
  // never decrease, as the pendulum appends each at its own clock.
  function stateAt(t: number): IStaggerPendulumTrajectoriesStateAtStart {
    const found: IStaggerPendulumTrajectoriesSpan =
      spans[
        Math.max(
          0,
          AutoMovieEngineKeyframeSearch.firstAfter(
            spans.length,
            (index: number): number => spans[index]!.phase.start,
            t,
          ) - 1,
        )
      ]!;
    const into: number = Math.max(0, t - found.phase.start);
    let rest: number = into;
    if (found.transfer !== undefined && found.duration !== undefined) {
      if (into < found.duration) return found.transfer(into);
      rest = into - found.duration;
    }
    const start: IStaggerPendulumTrajectoriesStateAtStart = found.held;
    const ch: number = Math.cosh(w * rest);
    const sh: number = Math.sinh(w * rest);
    const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      start.s,
      start.p,
    );
    return {
      p: start.p,
      s: AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          start.p,
          AutoMovieEngineVector3.scale(off, ch),
        ),
        AutoMovieEngineVector3.scale(start.v, sh / w),
      ),
      v: AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(off, w * sh),
        AutoMovieEngineVector3.scale(start.v, ch),
      ),
    };
  }
  return {
    trajectory: (t: number): IAutoMovieVector3 => stateAt(t).s,
    pressure: (t: number): IAutoMovieVector3 =>
      StaggerPendulum.flat(AutoMovieEngineVector3.add(centre, stateAt(t).p)),
    extrapolated: (t: number): IAutoMovieVector3 => {
      const { s, v }: ReturnType<typeof stateAt> = stateAt(t);
      return StaggerPendulum.flat(
        AutoMovieEngineVector3.add(
          centre,
          AutoMovieEngineVector3.add(s, AutoMovieEngineVector3.scale(v, 1 / w)),
        ),
      );
    },
  };
}

/*
 * The record of `IStaggerPendulumTrajectoriesStateAtStart`'s site.
 */
type IStaggerPendulumTrajectoriesStateAtStart = {
  s: IAutoMovieVector3;
  v: IAutoMovieVector3;
  p: IAutoMovieVector3;
};

/*
 * One prepared span: its phase, the weight shift's reader and seconds when it
 * has one, and the state its held pressure starts from.
 */
type IStaggerPendulumTrajectoriesSpan = {
  phase: staggerRecover.IPhase;
  transfer?: ReturnType<typeof prepareStaggerTransfer>;
  duration?: number;
  held: IStaggerPendulumTrajectoriesStateAtStart;
};
