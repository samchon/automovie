import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRitual,
  IAutoMovieResult,
} from "@automovie/interface";

import { signOfCross as ritualSignOfCross } from "../../../internal/ritual/signOfCross";
import { standingTransitionsGenuflect } from "../../../internal/standing-transitions/standingTransitionsGenuflect";

/** Devotional acts: the sign of the cross and the genuflection. */
export namespace AutoMovieMotionHumanRitual {
  /**
   * Make the sign of the cross with the fingertips of one hand.
   *
   * The pad of the middle finger, the fingers held flat together, touches the
   * forehead, the sternum and both shoulders in that order: the Latin rite
   * crosses the shoulders left then right, the Byzantine rite right then left.
   * The arm stops on each region before it aims at the next. The body keeps the
   * posture it entered, standing, sitting or kneeling.
   *
   * Events: `forehead`, `sternum`, `shoulderLeft` and `shoulderRight` as each
   * is touched. The act ends with the arm back at rest; cut from its end.
   *
   * @param context The occurrence, the signing hand (the right when absent)
   *   and the rite (Latin when absent).
   * @returns The prepared touches and the return.
   * @mechanics delegated
   */
  export function signOfCross(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRitual.ISignOfCross>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return ritualSignOfCross(context);
  }

  /**
   * Genuflect: bend the right knee to the floor, then rise at once (General
   * Instruction of the Roman Missal, no. 274).
   *
   * A row of `AutoMovieMotionHumanEveryday.kneel` on one knee, the right: the
   * right foot steps back and the knee lands at the kneel's own half-kneel
   * place behind the planted left foot, and the body rises with no hold. Its
   * timing, refusals and checks are the kneel's. For a genuflection signed
   * with the cross, play `signOfCross` first.
   *
   * Events: the kneel's, `stepBack` at the start, `kneeContact`, `settled`,
   * `kneeOff` and `stood`.
   *
   * @param context The occurrence, standing, and its manner.
   * @returns The prepared kneel and rise.
   * @throws {Error} As
   *   `AutoMovieMotionHumanEveryday.kneel` refuses.
   * @mechanics delegated
   */
  export function genuflect(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRitual.IGenuflect>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return standingTransitionsGenuflect(context);
  }
}
