import type {
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanPartAnswerForce,
  IAutoMovieMotionHumanPartExertForce,
  IAutoMovieMotionHumanPartNestle,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../locomotion/AutoMovieMotionHumanBase";

/**
 * Declares the force two performers exchange through their grips: the pull, the
 * pull that breaks a partner's base, the pulled body's answer, and a throw over
 * the thrower's body.
 *
 * Each function returns one operation of a composition. Bind the pull on the
 * puller's act and the answer on the pulled body's act. Time the answer's
 * phases from the operation itself (`IAutoMovieMotionHumanOperationLength`),
 * since the forces fix when a base breaks.
 */
export namespace AutoMovieMotionHumanForce {
  /**
   * Pull on a partner through grips and lean into the reaction.
   *
   * @param props The partner, the grip sites, the puller's hand, the direction,
   *   the force and the window.
   * @returns The pull, which acts on the partner over its window.
   * @todo Waits for a pull through a grip that both bodies answer. Then this
   *   declaration plays as it stands; today the compiler refuses it.
   */
  export function pull<Instant extends string>(
    props: IAutoMovieMotionHumanForce.IExert<Instant> &
      Required<Pick<IAutoMovieMotionHumanForce.IExert<Instant>, "force">>,
  ): IAutoMovieMotionHumanPartExertForce<Instant> {
    return { type: "exertForce", props };
  }

  /**
   * Pull a partner just hard enough to break the partner's base at the window's
   * end (kuzushi).
   *
   * @param props The partner, the grip sites, the puller's hand, the direction
   *   and the window.
   * @returns The pull, which acts on the partner over its window.
   * @todo Waits for a pull through a grip whose newtons the compiler finds from
   *   the partner's base. Then this declaration plays as it stands; today the
   *   compiler refuses it.
   */
  export function unbalance<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanForce.IExert<Instant>, "force">,
  ): IAutoMovieMotionHumanPartExertForce<Instant> {
    return { type: "exertForce", props };
  }

  /**
   * Bring the thrower's fulcrum under the partner (tsukuri), the feet planted.
   *
   * Step to the partner first. The throw itself is the partner's {@link pivot}.
   *
   * @param props The partner, the two regions that meet and the window.
   * @returns The entry.
   * @todo Waits for a region of one body that is led against a region of another
   *   over planted feet. Then this declaration plays as it stands; today the
   *   compiler refuses it.
   */
  export function enter<Instant extends string>(
    props: IAutoMovieMotionHumanForce.IEnter<Instant>,
  ): IAutoMovieMotionHumanPartNestle<Instant> {
    const { partner, fulcrum, on, start, end } = props;
    return AutoMovieMotionHumanBase.nestle({
      partner,
      region: fulcrum,
      partnerRegion: on,
      start,
      end,
    });
  }

  /**
   * Answer the sustained forces on the body: lean away and resist, or be drawn
   * along the pull until the base breaks.
   *
   * @param props The window and the outcome; the forces decide it when absent.
   * @returns The answer, which emits `braced` or `kuzushi`.
   * @todo Waits, for the outcome `drawn`, for a body that goes along with a force
   *   until its base breaks. Then this declaration plays as it stands; today the
   *   compiler answers a push alone.
   */
  export function respond<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanForce.IRespond<Instant>, "over">,
  ): IAutoMovieMotionHumanPartAnswerForce<Instant> {
    return { type: "answerForce", props };
  }

  /**
   * Be drawn off the base and turned over the thrower's fulcrum.
   *
   * Follow it from `release` with `AutoMovieMotionHumanFlight.arc`, launched by
   * the fulcrum that carried the body.
   *
   * @param props The window, the thrower and the two regions that meet.
   * @returns The answer, which emits `kuzushi` and `release`.
   * @todo Waits for a body that turns over a moving fulcrum of another one. Then
   *   this declaration plays as it stands; today the compiler refuses it.
   */
  export function pivot<Instant extends string>(
    props: IAutoMovieMotionHumanForce.IPivot<Instant>,
  ): IAutoMovieMotionHumanPartAnswerForce<Instant> {
    const { start, end, ...over }: IAutoMovieMotionHumanForce.IPivot<Instant> = props;
    return {
      type: "answerForce",
      props: { start, end, outcome: "drawn", over },
    };
  }
}
