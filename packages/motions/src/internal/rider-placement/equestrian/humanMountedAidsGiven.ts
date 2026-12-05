import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMounted,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IHumanMountedAidsGiven } from "./IHumanMountedAidsGiven";

/**
 * Every aid given over the performance, and the refusal of a required
 * transition no aid cues.
 * Parameter cue: The performance's cue reader.
 * Parameter start: The performance's start, film seconds.
 * Parameter duration: The performance's duration, seconds.
 * Parameter aids: The authored aids.
 * Parameter aided: The cue track of transitions that each need an aid; none when
 * absent.
 * Returns: The aids given, in time order.
 * For a latency of no time, an aid whose onset falls
 * before the performance, or a required transition with no aid.
 */
export function humanMountedAidsGiven(
  cue: IAutoMovieMotionHumanActionContext["cue"],
  start: number,
  duration: number,
  aids: readonly IAutoMovieMotionHumanMounted.IAid[],
  aided: string | undefined,
): IHumanMountedAidsGiven[] {
  const out: IHumanMountedAidsGiven[] = [];
  aids.forEach((aid: IAutoMovieMotionHumanMounted.IAid, i: number): void => {
    AutoMovieMotionHumanRefusal.Bound.above(`aids.${i}.latency`, aid.delay, 0, "s");
    for (const c of cue(aid.cue)) {
      const time: number = c.time - start;
      if (time < 0 || time > duration) continue;
      if (time - aid.delay < 0)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `aids.${i}.latency`,
          value: aid.delay,
          feasible: { kind: "range", minimum: 0, maximum: time, unit: "s" },
          reason: `the ${aid.kind} for the transition at ${time.toFixed(3)} s would begin before the performance`,
          fix: "shorten the latency or begin the performance earlier",
        });
      out.push({
        kind: aid.kind,
        ...(aid.side === undefined ? {} : { side: aid.side }),
        onset: time - aid.delay,
        time,
      });
    }
  });
  if (aided !== undefined)
    for (const c of cue(aided)) {
      const time: number = c.time - start;
      if (time < 0 || time > duration) continue;
      if (!out.some((g: IHumanMountedAidsGiven): boolean => Math.abs(g.time - time) < 1e-6))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "aided",
          value: c.time,
          feasible: null,
          reason: `the transition at film second ${c.time.toFixed(3)} is authored without its aid, and the take requires aided riding`,
          fix: "give an aid whose cue track holds the transition",
        });
    }
  return out.sort((a: IHumanMountedAidsGiven, b: IHumanMountedAidsGiven): number => a.onset - b.onset);
}
