import type {
  IAutoMovieMotionActionJoin,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { AutoMovieMotionHumanChainCore } from "./AutoMovieMotionHumanChainCore";

/** Build performer tracks without resolving their clocks. */
export namespace AutoMovieMotionHumanChain {
  /** Begin one performer's track. */
  export function subject(id: string): AutoMovieMotionHumanChainCore {
    return new AutoMovieMotionHumanChainCore(id);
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
}
