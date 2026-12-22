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
   * Both occurrences take the act's name as their id, and `act` receives the
   * two keys, so no id is written twice.
   *
   * @example
   *   const [ana, ben] = AutoMovieMotionHumanChain.duet("handshake", [a, b], (first, second) => [
   *     greet({ ...shared, partner: second }),
   *     greet({ ...shared, partner: first }),
   *   ]);
   *
   * @param id The act's name, unique on both tracks.
   * @param chains The two prefixes.
   * @param act The plays of the two roles, in the order of the prefixes.
   */
  export function duet(
    id: string,
    chains: readonly [AutoMovieMotionHumanChainCore, AutoMovieMotionHumanChainCore],
    act: (
      first: IAutoMovieMotionPerformance.IActionKey,
      second: IAutoMovieMotionPerformance.IActionKey,
    ) => readonly [IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay],
  ): readonly [AutoMovieMotionHumanChainCore, AutoMovieMotionHumanChainCore] {
    const [first, second] = ensemble(id, chains, ([a, b]) => act(a!, b!));
    return [first!, second!];
  }

  /**
   * Play one act of several performers whose declarations name each other. See
   * {@link duet} for the names.
   *
   * @param id The act's name, unique on every track.
   * @param chains The prefixes.
   * @param act One play for each prefix, in their order.
   */
  export function ensemble(
    id: string,
    chains: readonly AutoMovieMotionHumanChainCore[],
    act: (
      keys: readonly IAutoMovieMotionPerformance.IActionKey[],
    ) => readonly IAutoMovieMotionHumanPlay[],
  ): readonly AutoMovieMotionHumanChainCore[] {
    const plays = act(chains.map(({ subject: performer }) => ({ performer, action: id })));
    return together(chains.map((chain, index) => ({ chain, playing: { ...plays[index]!, id } })));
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
