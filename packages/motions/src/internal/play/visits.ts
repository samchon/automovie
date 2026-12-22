import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

/**
 * The phases of an arm that works at several places in turn. Each place opens
 * under its own name, and leaving it for the next one opens `<name>Left`.
 */
export function visits(
  places: readonly visits.IVisit[],
  /** Seconds from every place to the next. */
  travelSeconds: number,
  /** The instant that opens after the last place. */
  after: string,
): visits.ICourse {
  const phases: visits.Phase[] = [];
  const spans: visits.ISpan[] = [];
  places.forEach(({ name, seconds }, i) => {
    phases.push({ name, length: seconds, fixed: true });
    if (i === places.length - 1) spans.push({ start: name, end: after });
    else {
      const left = `${name}Left`;
      phases.push({ name: left, length: travelSeconds, fixed: true, event: false });
      spans.push({ start: name, end: left });
    }
  });
  return { phases, spans };
}

/** Companion types of {@link visits}. */
export namespace visits {
  export type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;

  export interface IVisit {
    /** The instant the hand arrives. */
    name: string;
    /** Seconds spent there. */
    seconds: number;
  }

  /** The hand's stay at one place. */
  export interface ISpan {
    start: string;
    end: string;
  }

  export interface ICourse {
    phases: readonly Phase[];
    /** One stay for each place, in the same order. */
    spans: readonly ISpan[];
  }
}
