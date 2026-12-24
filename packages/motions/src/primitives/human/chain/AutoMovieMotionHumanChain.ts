import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionActionJoin,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPlayChange,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { modifyPlay } from "../../../internal/play/modifyPlay";
import { AutoMovieMotionHumanChainCore } from "./AutoMovieMotionHumanChainCore";

/** Build performer tracks without resolving their clocks. */
export namespace AutoMovieMotionHumanChain {
  /**
   * Begin one performer's track.
   *
   * @param id The performer.
   * @param location The position of every play that states none. Without it each
   *   play states its own.
   */
  export function subject(
    id: string,
    location?: IAutoMovieCompilerLocation,
  ): AutoMovieMotionHumanChainCore {
    return new AutoMovieMotionHumanChainCore(id, [], location);
  }

  /** A participant's prefix and their role in the shared act. */
  export interface IPart {
    readonly chain: AutoMovieMotionHumanChainCore;
    readonly playing: AutoMovieMotionHumanChainCore.IProps;
  }

  /**
   * Start all roles after every prefix, including its overlays, has exited.
   * The compiler resolves the join from actual ends, including cuts.
   */
  export function together(
    parts: readonly IPart[],
  ): readonly AutoMovieMotionHumanChainCore[] {
    const [first, ...rest]: IAutoMovieMotionPerformance.IActionKey[] =
      parts.flatMap(({ chain }: IPart) =>
        chain.actions.map(({ id }: IAutoMovieMotionPerformance.IAction) => ({
          performer: chain.subject,
          action: id,
        })),
      );
    const join: IAutoMovieMotionActionJoin | undefined = first === undefined
      ? undefined
      : { type: "join", after: [first, ...rest] };
    return parts.map(({ chain, playing }: IPart) => {
      const track: AutoMovieMotionHumanChainCore = chain.play(playing);
      return join === undefined ? track : track.sync(join);
    });
  }

  /**
   * Play one act of two performers whose declarations name each other.
   *
   * Both occurrences take the act's name as their id. A role that names the other
   * one's action takes that performer's {@link key}.
   *
   * @example
   *   const [ana, ben] = AutoMovieMotionHumanChain.duet("handshake", [a, b], [
   *     greet({ ...shared, partner: AutoMovieMotionHumanChain.key("ben", "handshake") }),
   *     greet({ ...shared, partner: AutoMovieMotionHumanChain.key("ana", "handshake") }),
   *   ]);
   *
   * @param id The act's name, unique on both tracks.
   * @param chains The two prefixes.
   * @param plays The plays of the two roles, in the order of the prefixes.
   */
  export function duet(
    id: string,
    chains: readonly [AutoMovieMotionHumanChainCore, AutoMovieMotionHumanChainCore],
    plays: readonly [IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay],
  ): readonly [AutoMovieMotionHumanChainCore, AutoMovieMotionHumanChainCore] {
    const [first, second] = ensemble(id, chains, plays);
    return [first!, second!];
  }

  /**
   * Name one performer's action, such as a partner's role in a shared act.
   *
   * @param performer The performer.
   * @param action The id of the action; the act's name in a {@link duet} or an
   *   {@link ensemble}.
   */
  export function key(
    performer: string,
    action: string,
  ): IAutoMovieMotionPerformance.IActionKey {
    return { performer, action };
  }

  /**
   * Play one act of several performers whose declarations name each other. See
   * {@link duet} for the names.
   *
   * @param id The act's name, unique on every track.
   * @param chains The prefixes.
   * @param plays One play for each prefix, in their order.
   */
  export function ensemble(
    id: string,
    chains: readonly AutoMovieMotionHumanChainCore[],
    plays: readonly IAutoMovieMotionHumanPlay[],
  ): readonly AutoMovieMotionHumanChainCore[] {
    return together(
      chains.map((chain, index) => ({
        chain,
        playing: { ...plays[index]!, id },
      })),
    );
  }

  /**
   * Change a play that a template returned without copying its declaration.
   *
   * @example
   *   // Pick the mug up, tilting the head and leaving the left arm free.
   *   AutoMovieMotionHumanChain.modify(pickUp, {
   *     posture: { angles: { head: [0, 0, 8] }, start: "start", end: "end", rise: 0.3, fall: 0.3 },
   *     keepFree: ["leftArm", "leftHand"],
   *   });
   *
   * @param play The play.
   * @param change What it shows, follows, adds or gives up besides, and how it ends
   *   when it is cut.
   */
  export function modify(
    play: IAutoMovieMotionHumanPlay,
    change: IAutoMovieMotionHumanPlayChange,
  ): IAutoMovieMotionHumanPlay {
    return modifyPlay(play, change);
  }
}
