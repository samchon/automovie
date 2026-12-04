import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { StationarySeatAdmission } from "../../compose/locomotion/StationarySeatAdmission";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A motion prepared at the time it needs: a motion that moves a hand faster
 * than its speed bound is prepared again slower, by the factor its refusal
 * names, the span it needs over the span it had.
 *
 * Scaling time by a factor keeps a path and divides every speed on it by the
 * factor (Hollerbach 1984, "Dynamic scaling of manipulator trajectories", J Dyn
 * Syst Meas Control 106:102), so one preparation more meets the bound where the
 * path stays. Where the slower base moves the path once, the second takes the
 * secant through the two refusals, exact where the span grows affinely with the
 * time scale. A preparation stops at the first arm group that refuses, so one
 * that meets a group's need can reveal another's, stepped to in turn: each
 * refusing source has its own replans, a group of the preparation by its place
 * among them, any other refusal under none. A source that still refuses has the
 * action refused with the whole time it needs. The slower time reaches the
 * template through the action's time scale
 * (`IAutoMovieMotionHumanActionContext.tempo`).
 */
export function preparePaceHumanMotion<Motion>(
  prepare: (context: IAutoMovieMotionHumanActionContext) => Motion,
): (
  context: IAutoMovieMotionHumanActionContext,
  previous?: preparePaceHumanMotion.IResults,
) => preparePaceHumanMotion.IPaced<Motion> {
  return (
    context: IAutoMovieMotionHumanActionContext,
    previous?: preparePaceHumanMotion.IResults,
  ): preparePaceHumanMotion.IPaced<Motion> => {
    const first: number = context.tempo ?? 1;
    function attempt(
      tempo: number,
      sources: readonly ISource[],
      earlier: preparePaceHumanMotion.IResults | undefined,
    ): preparePaceHumanMotion.IPaced<Motion> {
      const paced: IAutoMovieMotionHumanActionContext =
        tempo === first ? context : { ...context, tempo };
      let refused: IRefusedGroup | undefined;
      const handover: preparePaceHumanMotion.IHandover =
        preparePaceHumanMotion.handover(
          earlier,
          (group: string, error: unknown): void => {
            refused = { group, error };
          },
        );
      try {
        return {
          context: paced,
          motion: prepare({ ...paced, handover }),
          results: preparePaceHumanMotion.results(handover),
        };
      } catch (error: unknown) {
        const read: ISpan | undefined = span(error);
        const factor: number = read === undefined ? 1 : read.needs / read.had;
        if (read === undefined || factor <= 1) throw error;
        const group: ISource["group"] =
          refused !== undefined && refused.error === error
            ? refused.group
            : read.group;
        const last: ISource | undefined = sources.find(
          (source: ISource): boolean => source.group === group,
        );
        const replans: number = last?.replans ?? 0;
        if (replans >= REPLANS) {
          const total: number = (tempo / first) * factor;
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "duration",
            value: total,
            feasible: null,
            reason: `the action needs at least ${total.toFixed(3)} times its time for its hands to move within the speed bound: replanned at ${(tempo / first).toFixed(3)} times its time, it still needs ${factor.toFixed(3)} times that`,
            fix: "give the action more time",
          });
        }
        const slope: number =
          last === undefined || tempo - last.tempo <= 0
            ? 0
            : (read.had - last.had) / (tempo - last.tempo);
        const secant: number =
          slope > 0 ? tempo + (read.needs - read.had) / slope : 0;
        return attempt(
          Math.max(secant, tempo * factor),
          [
            ...sources.filter((source: ISource): boolean => source !== last),
            { group, replans: replans + 1, tempo, had: read.had },
          ],
          preparePaceHumanMotion.results(handover),
        );
      }
    }
    return attempt(first, [], previous);
  };
}

export namespace preparePaceHumanMotion {
  /* A motion and the context it was prepared in, at its time scale. */
  export interface IPaced<Motion = IAutoMovieMotionHumanPrepared> {
    /* The context. */
    context: IAutoMovieMotionHumanActionContext;

    /* The motion. */
    motion: Motion;

    /* Prepared results for another preparation of this occurrence. */
    results: IResults;
  }

  export interface IResults {
    arms: readonly IAutoMovieMotionHumanArmPlanned.IWarm[];
    seats: StationarySeatAdmission.Results | undefined;
  }

  export interface IHandover
    extends IAutoMovieMotionHumanActionContext.IHandover,
      StationarySeatAdmission.IHandover {}

  export function results(handover: IHandover): IResults {
    return {
      arms: handover.last,
      seats: StationarySeatAdmission.results(handover),
    };
  }

  /* One preparation borrows the previous solutions and owns its writes. */
  export function handover(
    previous: IResults | undefined,
    refuse?: IAutoMovieMotionHumanActionContext.IHandover["refuse"],
  ): IHandover {
    let ordinal: number = 0;
    const warm: readonly IAutoMovieMotionHumanArmPlanned.IWarm[] =
      previous?.arms ?? [];
    return {
      ...StationarySeatAdmission.handover(previous?.seats),
      warm,
      last: [...warm],
      next: (): number => ordinal++,
      ...(refuse === undefined ? {} : { refuse }),
    };
  }
}

interface IRefusedGroup {
  group: string;
  error: unknown;
}

/*
 * One refusing source: its replans so far, and its last refusal's span at the
 * time scale it was prepared at.
 */
interface ISource {
  /* The refusing arm group; none for any other refusal. */
  group: string | number | undefined;

  /* How many replans it has had. */
  replans: number;

  /* The time scale. */
  tempo: number;

  /* The span it had, seconds. */
  had: number;
}

/*
 * A speed refusal's span: what it had and what it needs, seconds.
 */
interface ISpan {
  /* The refusing arm group; none for any other refusal. */
  group: number | undefined;

  /* The span it had. */
  had: number;

  /* The least span it needs. */
  needs: number;
}

/*
 * How many times a motion is prepared slower before its action is refused.
 */
const REPLANS: number = 2;

/*
 * The span a speed refusal had and the span it needs, seconds; none for any
 * other refusal.
 */
function span(error: unknown): ISpan | undefined {
  if (
    !(error instanceof AutoMovieMotionHumanRefusal) ||
    error.kind !== "reach" ||
    error.axis !== "duration" ||
    error.feasible === null ||
    error.feasible === undefined ||
    error.feasible.kind !== "range" ||
    error.feasible.unit !== "s" ||
    error.feasible.minimum === null ||
    typeof error.value !== "number" ||
    error.value <= 0
  )
    return undefined;
  return {
    group: error.group,
    had: error.value,
    needs: error.feasible.minimum,
  };
}
