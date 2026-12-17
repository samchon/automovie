import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHandover,
  IAutoMovieMotionHumanHandoverAction,
  IAutoMovieMotionHumanHandshake,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanReceive,
  IAutoMovieResult,
} from "@automovie/interface";

import { playHandover } from "../../../internal/partner-exchange/playHandover";
import { playHandshake } from "../../../internal/partner-exchange/playHandshake";

/** Action templates for props handed over and hands offered between partners. */
export namespace AutoMovieMotionHumanExchange {
  /** Withdraw the offer on arrival or keep it out while the partner declines. */
  export type RetainedOutcome = Exclude<
    IAutoMovieMotionHumanHandover.Outcome,
    "transfer"
  >;

  /** The giver's prop, receiving grip, partner and outcome. */
  export type IHandOverParams = Omit<
    IAutoMovieMotionHumanHandoverAction.IParams,
    "mass"
  >;

  /** The offered prop, grip, giver and the same outcome as the giver's. */
  export type IReceiveParams = Omit<IAutoMovieMotionHumanReceive.IParams, "mass">;

  /**
   * One partner's part of a handshake: the partner, the hand, the pump count
   * and the outcome, `shake` when absent.
   */
  export type IHandshakeParams = IAutoMovieMotionHumanHandshake.IParams;

  /**
   * Offer a prop already held in one hand to a partner.
   *
   * Play with {@link receive} at the same start, naming the same prop, grip,
   * hands and outcome. Both roles meet at waist height on one clock.
   *
   * In a transfer, the hand holds the prop at `offered` until the receiver's
   * grip has closed, opens at `release` and returns empty. In a withdrawal it
   * takes the prop back as it arrives, and in a decline after waiting. Both keep
   * the prop through a cut to stand or walk. `offerEnd` is the end of the offer
   * in every outcome. The feet or seat stay where they bear.
   *
   * @param context The occurrence and the prop already in the giving hand.
   * @returns The prepared offer, decisive at `offered`, or findings for the
   *   grip, held prop, partner or reachable meeting.
   * @mechanics delegated
   */
  export function handOver(
    context: IAutoMovieMotionHumanActionContext<IHandOverParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { prop, to, handle, hand, receiverHand, outcome }: IHandOverParams =
      context.params;
    return playHandover(context, {
      role: "giver",
      giver: context.subject,
      receiver: to,
      giverHand: hand,
      receiverHand,
      prop,
      handle,
      outcome,
    });
  }

  /**
   * Take a prop a partner offers, or answer an offer that is kept.
   *
   * Play with {@link handOver} at the same start, naming its prop, free grip
   * and outcome.
   *
   * In a transfer, the hand closes on the offered grip at `gripClosed`, holds
   * still while the giver lets go, and has brought the prop to the carrying
   * place by `taken`. It keeps the prop through a cut to stand or walk. In a
   * withdrawal, the hand stops short of the prop at `stopped` and returns empty.
   * A decline keeps the entry pose. The feet or seat stay where they bear.
   *
   * @param context The occurrence and the giver's corresponding offer.
   * @returns The prepared receiving role, or findings for a missing grip or
   *   partner, or a meeting beyond reach.
   * @mechanics delegated
   */
  export function receive(
    context: IAutoMovieMotionHumanActionContext<IReceiveParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { prop, partner, handle, hand, giverHand, outcome }: IReceiveParams =
      context.params;
    return playHandover(context, {
      role: "receiver",
      giver: partner,
      receiver: context.subject,
      giverHand,
      receiverHand: hand,
      prop,
      handle,
      outcome,
    });
  }

  /**
   * Shake a partner's hand, or offer a hand the partner declines.
   *
   * Give both performers the same start, hand and pump count, and matching
   * outcomes: `shake` with `shake`, `offer` with `refuse`. Both meet at waist
   * height on one clock.
   *
   * In a shake, the fingers open on the way (Jeannerod 1984) and are closed
   * around the partner's hand at `ready`, also `clasp` and `gripClosed`. The
   * joined hands pump `count` cycles at 2.43 Hz (Tagne et al. 2016) until
   * `shakeEnd`, rest together for what is left of the greeting's 1.5 to 2.5 s,
   * and part at `relax`, also `release`.
   *
   * In an offer, the open palm waits at the meeting and goes back from `relax`,
   * while the refuser keeps the entry pose.
   *
   * The feet or seat stay where they bear. A cut to stand before `ready`
   * withdraws the reach; stand and walk are free again from `relax`.
   *
   * @param context The occurrence, partner, hand, pump count and outcome.
   * @returns The prepared part, decisive at `ready`, or findings for a pump
   *   count, a missing partner or a meeting beyond reach.
   * @mechanics delegated
   */
  export function handshake(
    context: IAutoMovieMotionHumanActionContext<IHandshakeParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playHandshake(context);
  }
}
