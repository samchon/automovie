import type {
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

/**
 * A held tool that goes round its places on moving skin again and again.
 *
 * A round takes the places in order and comes back to the first one. The tool is at the first
 * place when `name` opens and again when `after` does, and at the n-th place after it when
 * `<name>Leg<n>` opens.
 *
 * @param props The places of one round, how many rounds there are and their seconds.
 * @returns The phases of the rounds, and the stages of the arm on their instants.
 * @todo Waits for the engine to lead a held tool between places that both move with a body, on
 *   a path that stays on its surface. Then one stroke along the skin replaces these stops.
 */
export function toolRounds(props: toolRounds.IProps): toolRounds.ICourse {
  const { name, after, places, count, seconds } = props;
  const legs: number = count * places.length;
  const opens = (leg: number): string => leg === 0
    ? name
    : leg === legs
      ? after
      : `${name}Leg${leg}`;
  return {
    phases: Array.from({ length: legs }, (_, leg) => ({
      name: opens(leg),
      length: seconds / legs,
      fixed: true,
    })),
    stages: Array.from({ length: legs + 1 }, (_, leg) => ({
      type: "goal",
      start: opens(leg),
      end: opens(leg),
      goal: places[leg % places.length]!,
    })),
  };
}

/** Companion types of {@link toolRounds}. */
export namespace toolRounds {
  export interface IProps {
    /** The instant the tool arrives, from which the instants between are named. */
    readonly name: string;

    /** The instant the last round is closed, which the caller's next phase opens. */
    readonly after: string;

    /** The places of one round in order; the first one also closes it. */
    readonly places: readonly [IAutoMovieMotionHumanEffectorGoal, ...IAutoMovieMotionHumanEffectorGoal[]];

    readonly count: number;

    /** Seconds of all the rounds together. */
    readonly seconds: number;
  }

  export interface ICourse {
    readonly phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[];
    readonly stages: readonly IAutoMovieMotionHumanReach.IStage<string>[];
  }
}
