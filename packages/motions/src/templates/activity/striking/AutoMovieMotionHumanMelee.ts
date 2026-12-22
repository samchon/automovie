import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanFencing as Fencing } from "./AutoMovieMotionHumanFencing";

/** Stage targets with +X to the performer's left, +Y up and +Z forward. */
export namespace AutoMovieMotionHumanMelee {
  export type ISwing = Omit<Fencing.ICut, "from" | "through" | "edge" | "tip">;

  /** Swing the club across from the weapon side. */
  export function clubSwing(props: ISwing): IAutoMovieMotionHumanPlay {
    return {
      ...Fencing.cut({
        ...props, from: "forehand", edge: "strike", tip: "strike",
        through: { x: props.side === "right" ? 1 : -1, y: 0, z: 0 },
      }),
      name: "clubSwing",
    };
  }

  /** Bring the striking surface down from overhead. */
  export function clubStrike(props: ISwing): IAutoMovieMotionHumanPlay {
    return {
      ...Fencing.cut({ ...props, from: "above", edge: "strike", tip: "strike", through: { x: 0, y: -1, z: 0 } }),
      name: "clubStrike",
    };
  }

  /** Slash across from the weapon side. */
  export function knifeSlash(props: ISwing): IAutoMovieMotionHumanPlay {
    return {
      ...Fencing.cut({
        ...props, from: "forehand",
        through: { x: props.side === "right" ? 1 : -1, y: 0, z: 0 },
      }),
      name: "knifeSlash",
    };
  }

  /** Return across from the opposite side. */
  export function knifeBackslash(props: ISwing): IAutoMovieMotionHumanPlay {
    return {
      ...Fencing.cut({
        ...props, from: "backhand",
        through: { x: props.side === "right" ? -1 : 1, y: 0, z: 0 },
      }),
      name: "knifeBackslash",
    };
  }

  /** Drive the point forward. */
  export function knifeStab(props: Omit<Fencing.IAttack, "through" | "tip">): IAutoMovieMotionHumanPlay {
    return {
      ...Fencing.thrust({ ...props, through: { x: 0, y: 0, z: 1 } }),
      name: "knifeStab",
    };
  }

  /** Enter in reverse grip and bring the point down. */
  export function stabOverhand(props: Omit<ISwing, "handle">): IAutoMovieMotionHumanPlay {
    return {
      ...Fencing.cut({
        ...props, from: "above", handle: "reverseGrip", edge: "point", through: { x: 0, y: -1, z: 0 },
      }),
      name: "stabOverhand",
    };
  }
}
