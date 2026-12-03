import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";

/*
 * A court phrase's timetable: its own preparation and attack, a 0.22 s
 * follow-through, a 0.85 s finish while the ball leaves and a 0.34 s return. The
 * common phase clock applies the manner to the movements and its hold factor
 * to the finish. The spans are provisional.
 * Parameter phrase: The phrase's preparation and attack, seconds.
 * Returns: The phrase clock.
 */
export function ballCourtClock(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IParams>,
  phrase: ballCourtClock.IPhrase,
): IAutoMovieMotionHumanPhases<ballCourtClock.Instant> {
  return AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "preparation", length: phrase.prepare, event: false },
      { name: "ready", length: 0, still: true },
      { name: "strokeStart", length: phrase.attack },
      { name: "stroke", length: 0.22 },
      { name: "strokeEnd", length: 0.85, still: true },
      { name: "relax", length: 0.34 },
    ],
    manner: context.params.manner,
  });
}

/*
 * A court phrase's own spans.
 */
export namespace ballCourtClock {
  export type Instant =
    | "start"
    | "preparation"
    | "ready"
    | "strokeStart"
    | "stroke"
    | "strokeEnd"
    | "relax"
    | "end";

  /*
   * The preparation and the attack of one court phrase.
   */
  export interface IPhrase {
    /*
     * Seconds into the stroke's start.
     */
    prepare: number;

    /*
     * Seconds of the stroke to its release or its peak.
     */
    attack: number;
  }
}
