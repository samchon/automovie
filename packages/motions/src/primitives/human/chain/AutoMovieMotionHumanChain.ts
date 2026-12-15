import type {
  IAutoMovieChain,
  IAutoMovieComposition,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";

import { emptyHumanActionChain } from "../../../internal/human-action-chain/emptyHumanActionChain";
import { joinHumanActionChains } from "../../../internal/human-action-chain/joinHumanActionChains";
import { AutoMovieMotionHumanChainCore } from "./AutoMovieMotionHumanChainCore";

/**
 * One performer's acts in order, each a template function handed to `play`.
 * Appending an act returns a new chain.
 *
 *   const take = AutoMovieMotionHumanChain.subject("alice")
 *     .play({ name: "walk", template: AutoMovieMotionHumanGait.walk, params: { to } })
 *     .play({ name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 1 } });
 *
 * Modeled on three.js `AnimationMixer.clipAction(clip)`: what plays is handed
 * over where it plays, never looked up by name.
 */
export class AutoMovieMotionHumanChain extends AutoMovieMotionHumanChainCore {
  /**
   * An empty chain of one performer.
   *
   * @param subject The performer's id.
   * @returns The chain.
   */
  public static subject(subject: string): AutoMovieMotionHumanChain {
    return new AutoMovieMotionHumanChain(subject, emptyHumanActionChain());
  }

  /**
   * Join several performers' chains by an act they do together: every one plays
   * their part once all the chains have ended.
   *
   * @param parts Each performer's chain and the part they play, in the order
   *   the parts are placed. Each part carries its template's own parameters.
   * @returns The joined chain.
   * @throws {Error} When one person takes two parts.
   */
  public static together<Params extends readonly object[]>(
    parts: {
      readonly [Index in keyof Params]: AutoMovieMotionHumanChain.IPart<
        Params[Index]
      >;
    },
  ): IAutoMovieChain {
    return joinHumanActionChains<Params>(
      parts,
      (
        subject: string,
        playing: IAutoMovieMotionHumanPlaying<Params[number]>,
      ): IAutoMovieComposition =>
        AutoMovieMotionHumanChain.subject(subject).play(playing).node,
    );
  }
}

/** Contracts of {@link AutoMovieMotionHumanChain}. */
export namespace AutoMovieMotionHumanChain {
  /** One performer's part of an act done together. */
  export interface IPart<Params extends object = object> {
    /** Their chain so far. */
    chain: AutoMovieMotionHumanChainCore;

    /** What they play. */
    playing: IAutoMovieMotionHumanPlaying<Params>;
  }
}
