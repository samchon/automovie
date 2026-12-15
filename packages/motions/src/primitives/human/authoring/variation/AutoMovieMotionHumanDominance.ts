import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDominance,
} from "@automovie/interface";

import { resolveHumanDominance } from "../../../../internal/human-performance-reading/resolveHumanDominance";

/**
 * The limb an action performs with when its author names none: the
 * performer's dominant hand or foot (`IAutoMovieMotionHumanPerformer.dominance`),
 * which the performance resolves once per performer onto the action's context.
 *
 * A law reads its default side here instead of writing `"right"`, so a
 * left-handed character keeps the same hand from action to action and shot to
 * shot. A side the author names keeps precedence. A law that defaults a
 * partner's limb passes that partner's reader (`context.performer(subject)`),
 * which carries the partner's own dominance, so both partners' laws agree. A
 * side a later stage needs, such as a played demand's, is read here once, at
 * the preparation that has the context, and handed down resolved. Dominance only mirrors which
 * limb performs; it changes no outcome, target or contact.
 *
 * No refusal; skill and seed change nothing here.
 *
 * @example
 *   const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
 *     context,
 *     context.params.side,
 *   );
 */
export namespace AutoMovieMotionHumanDominance {
  /**
   * The performer's resolved dominant hand and foot; right for both on a
   * context or reader built outside a performance.
   *
   * @param context The action's context, or a partner's reader.
   * @returns The dominance.
   */
  export function of(
    context: Pick<IAutoMovieMotionHumanActionContext, "dominance">,
  ): IAutoMovieMotionHumanDominance {
    return context.dominance ?? resolveHumanDominance({});
  }

  /**
   * The hand an action performs with: the named one, else the dominant hand.
   *
   * @param context The action's context, or a partner's reader.
   * @param named The side the author named; none when absent.
   * @returns The side.
   */
  export function hand(
    context: Pick<IAutoMovieMotionHumanActionContext, "dominance">,
    named?: AutoMovieHumanSide,
  ): AutoMovieHumanSide {
    return named ?? of(context).hand;
  }

  /**
   * The foot an action performs or leads with: the named one, else the
   * dominant foot.
   *
   * @param context The action's context, or a partner's reader.
   * @param named The side the author named; none when absent.
   * @returns The side.
   */
  export function foot(
    context: Pick<IAutoMovieMotionHumanActionContext, "dominance">,
    named?: AutoMovieHumanSide,
  ): AutoMovieHumanSide {
    return named ?? of(context).foot;
  }

  /**
   * A fighting stance: the named one, else the dominant hand's, the strong
   * hand held at the rear (`orthodox` for a right-hander, `southpaw` for a
   * left-hander).
   *
   * @param context The action's context, or a partner's reader.
   * @param named The stance the author named; none when absent.
   * @returns The stance.
   */
  export function stance(
    context: Pick<IAutoMovieMotionHumanActionContext, "dominance">,
    named?: "orthodox" | "southpaw",
  ): "orthodox" | "southpaw" {
    return named ?? (of(context).hand === "right" ? "orthodox" : "southpaw");
  }

  /**
   * The other side.
   *
   * @param side A side.
   * @returns Its opposite.
   */
  export function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
    return side === "right" ? "left" : "right";
  }
}
