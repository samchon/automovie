import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanFencing as Fencing } from "./AutoMovieMotionHumanFencing";

/** Strokes of a club and a knife, each along its own line as the performer sees the target. */
export namespace AutoMovieMotionHumanMelee {
  export type ISwing = Omit<Fencing.ICut, "from" | "through" | "edge" | "tip">;

  /** Swing the club across from the weapon side. */
  export function clubSwing(props: ISwing): IAutoMovieMotionHumanPlay {
    return {
      ...Fencing.cut({
        ...props, from: "forehand", edge: "strike", tip: "strike",
      }),
      name: "clubSwing",
    };
  }

  /** Bring the striking surface down from overhead. */
  export function clubStrike(props: ISwing): IAutoMovieMotionHumanPlay {
    return {
      ...Fencing.cut({ ...props, from: "above", edge: "strike", tip: "strike" }),
      name: "clubStrike",
    };
  }

  /** Slash across from the weapon side. */
  export function knifeSlash(props: ISwing): IAutoMovieMotionHumanPlay {
    return {
      ...Fencing.cut({
        ...props, from: "forehand",
      }),
      name: "knifeSlash",
    };
  }

  /** Return across from the opposite side. */
  export function knifeBackslash(props: ISwing): IAutoMovieMotionHumanPlay {
    return {
      ...Fencing.cut({
        ...props, from: "backhand",
      }),
      name: "knifeBackslash",
    };
  }

  /** Drive the point forward. */
  export function knifeStab(
    props: Omit<Fencing.IAttack, "through" | "tip">,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...Fencing.thrust(props),
      name: "knifeStab",
    };
  }

  /** Enter in reverse grip and bring the point down. */
  export function stabOverhand(
    props: Omit<ISwing, "handle">,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...Fencing.cut({
        ...props, from: "above", handle: "reverseGrip", edge: "point",
      }),
      name: "stabOverhand",
    };
  }
}
