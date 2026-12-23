import type {
  IAutoMovieMotionAgenda,
  IAutoMovieMotionAgendaCommand,
} from "@automovie/interface";

/** Give background actors ordered jobs at stations with bounded capacity. */
export namespace AutoMovieMotionHumanAgenda {
  /** An agenda and the routes binding its walks are planned with. */
  export interface IProps {
    /** Authored location for the command and its diagnostics. */
    source: string;

    /** The stations, actors and objects. */
    agenda: IAutoMovieMotionAgenda;

    /** Name of the `agendaRoutes` binding: the environment, places and walkers. */
    routes: string;
  }

  /**
   * Declare the `agenda` command; the motion compiler plans it.
   *
   * The compiler plans each walk through the bound environment and runs the
   * actors as processes of a discrete-event simulation ported from SimPy.
   * Each station is a priority resource of its capacity: actors who find it
   * full wait in arrival order and are served as places are freed. At each
   * closing the station takes all its places ahead of waiting actors, after
   * those already served finish, and gives them back at the next opening.
   * Each station keeps the objects left at it in a filter store; a carry
   * waits there until its object is put down. An object has one owner at a
   * time, from the take to the end of the give. Ties at one second go to
   * stations first, then the lower subject id, then the earlier actor.
   *
   * A job that cannot be done fails by name, and its actor's later jobs fail
   * after it, while every other actor is planned. An agenda with a duplicate
   * id, an unknown station, place, walker or object, a stay that is not
   * positive, a start before the film, opening hours out of order or a loop
   * without a finite count is refused.
   *
   * The plan is a pure function of the agenda and the routes binding, so a
   * read at any second, in any order or across a cut sees the same timetable.
   *
   * @todo Waits for a schedule over resources in the compiler: the choice of each
   *   actor's next job from a declared list as the places it needs become free.
   *   No evaluator answers the `agenda` command today, so binding it fails. The
   *   command itself then stays as it is.
   */
  export function command(props: IProps): IAutoMovieMotionAgendaCommand {
    return {
      type: "agenda",
      source: props.source,
      agenda: props.agenda,
      routes: props.routes,
    };
  }
}
