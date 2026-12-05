import type { IAutoMovieMotionEvent } from "@automovie/interface";

/*
 * The polo stroke's timetable.
 */
/**
 * The stroke's bounds and instants, seconds from the action's start.
 */
export interface IHumanPoloTimetableTimetable {
  /**
   * The lean out, degrees.
   */
  lean: number;

  /**
   * The ball's speed off the head, m/s.
   */
  speed: number;

  /**
   * The contact.
   */
  contact: number;

  /**
   * The take-away.
   */
  takeAway: number;

  /**
   * The top of the back-swing.
   */
  top: number;

  /**
   * The finish.
   */
  finish: number;

  /**
   * The stroke's own length, seconds.
   */
  end: number;

  /**
   * The stroke's cues.
   */
  events: IAutoMovieMotionEvent[];
}
