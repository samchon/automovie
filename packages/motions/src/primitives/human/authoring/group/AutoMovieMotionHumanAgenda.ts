import type {
  IAutoMovieError,
  IAutoMovieMotionAgenda,
  IAutoMovieMotionAgendaPlan,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { planAgenda } from "../../../../internal/agenda/planAgenda";

/** Give background actors ordered jobs at stations with bounded capacity. */
export namespace AutoMovieMotionHumanAgenda {
  /** An agenda and how long each walk takes. */
  export interface IProps {
    /** The stations, actors and objects. */
    agenda: IAutoMovieMotionAgenda;

    /**
     * The seconds an actor takes to walk from one named place to another,
     * leaving at film second `at`, or the findings of a walk that cannot be
     * made. A production reads it from `AutoMovieCoreBuiltRoute.plan` and the
     * actor's pace; the plan reads each walk once.
     */
    leg: (
      from: string,
      to: string,
      at: number,
    ) => IAutoMovieResult<number, IAutoMovieError, null>;
  }

  /**
   * Plan each actor's walks and stays on the film clock.
   *
   * The actors run as processes of a discrete-event simulation ported from
   * SimPy. Each station is a priority resource of its capacity: actors who
   * find it full wait in arrival order and are served as places are freed. At
   * each closing the station takes all its places ahead of waiting actors,
   * after those already served finish, and gives them back at the next
   * opening. Each station keeps the objects left at it in a filter store; a
   * carry waits there until its object is put down. An object has one owner
   * at a time, from the take to the end of the give. Ties at one second go to
   * stations first, then the lower subject id, then the earlier actor.
   *
   * A job that cannot be done fails by name, and its actor's later jobs fail
   * after it, while every other actor is planned. An agenda with a duplicate
   * id, an unknown station or object, a stay that is not positive, a start
   * before the film, opening hours out of order or a loop without a finite
   * count is refused.
   *
   * The plan is a pure function of the agenda and the leg reader, so a read at
   * any second, in any order or across a cut sees the same timetable.
   */
  export function plan(
    props: IProps,
  ): IAutoMovieResult<IAutoMovieMotionAgendaPlan, IAutoMovieMotionError, null> {
    return planAgenda(props);
  }
}
