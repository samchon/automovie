import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

/**
 * Step from place to place, one foot after the other, with a stop wherever something else is
 * done meanwhile.
 *
 * Foot `k` lands at `<name><k>`. After a stop the next foot leaves at `<name><k>Left`.
 *
 * @param props The places, the stops and the seconds.
 * @param from The instant the first foot leaves.
 */
export function passage(props: passage.IProps, from: string): passage.IPassage {
  const { name, steps, stops = [], seconds } = props;
  const stopAt = (k: number): passage.IStop | undefined => stops.find(
    ({ after }) => after === k,
  );
  const landed = (k: number): string => k === 0 ? from : `${name}${k}`;
  const leaving = (k: number): string => k > 0 && stopAt(k) !== undefined
    ? `${name}${k}Left`
    : landed(k);
  const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
    { name: from, length: seconds.step },
  ];
  for (let k = 1; k <= steps.length; ++k) {
    const stop: passage.IStop | undefined = stopAt(k);
    const next: number = k === steps.length ? seconds.settle : seconds.step;
    if (stop === undefined) phases.push({ name: landed(k), length: next });
    else phases.push({ name: landed(k), length: stop.seconds }, ...stop.timed ?? [], { name: leaving(k), length: next, event: false });
  }
  return {
    phases,
    landed,
    leaving,
    footfalls: steps.map(({ side, to }, i) => ({
      side,
      point: "sole",
      target: to,
      leave: leaving(i),
      time: landed(i + 1),
    })),
  };
}

/** Companion types of {@link passage}. */
export namespace passage {
  /** One foot goes to a place and stays there until its next turn. */
  export interface IStep {
    readonly side: AutoMovieHumanSide;

    /** Where its sole is: the bearing point, +Y out of the floor and +Z the way the toes point. */
    readonly to: IAutoMovieMotionFrameTarget;
  }

  export interface IStop {
    /** The step after whose landing both feet stay, counted from 1. */
    readonly after: number;

    /** Seconds from that landing to the first of `timed`, or to the next step. */
    readonly seconds: number;

    /** What else is timed before the next step; nothing when absent. */
    readonly timed?: readonly IAutoMovieMotionHumanPhases.IPhase<string>[];
  }

  export interface ISeconds {
    /** Seconds from one landing to the next. @exclusiveMinimum 0 */
    readonly step: number;

    /** Seconds after the last landing. @exclusiveMinimum 0 */
    readonly settle: number;
  }

  export interface IProps {
    /** The stem of the published instants. */
    readonly name: string;

    readonly steps: readonly IStep[];
    readonly stops?: readonly IStop[];
    readonly seconds: ISeconds;
  }

  export interface IPassage {
    readonly phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[];
    readonly footfalls: readonly IAutoMovieMotionHumanBase.IFootfall<string>[];

    /** The instant step `k` lands; for 0 the instant the first foot leaves. */
    readonly landed: (k: number) => string;

    /** The instant the foot after step `k` leaves. */
    readonly leaving: (k: number) => string;
  }
}
