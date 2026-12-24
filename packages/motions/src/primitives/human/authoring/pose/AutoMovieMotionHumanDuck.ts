import type {
  IAutoMovieMotionHumanDuck,
  IAutoMovieMotionHumanPartKeepClear,
  IAutoMovieMotionHumanPartTrunkCrouch,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

import { AutoMovieMotionHumanTrunk } from "./AutoMovieMotionHumanTrunk";

/** Declares the head passing under something it would otherwise strike. */
export namespace AutoMovieMotionHumanDuck {
  /**
   * Require the head to be below an edge while the body passes it: a low lintel,
   * a car's roof rail, a branch.
   *
   * It lowers nothing. Another part moves the body under the edge and lowers the
   * head, and a passage in which the head would strike is refused. `pass` declares
   * the crouch with it.
   *
   * @todo Waits for a clearance that lowers the head as far as the edge asks. Then
   *   the crouch that `pass` takes from the author is only a wish about how the body
   *   bends.
   *
   * @param props The edge, the interval under it and the kept gap.
   * @returns The head's clearance.
   */
  export function under<Instant extends string>(
    props: IAutoMovieMotionHumanDuck.IUnder<Instant>,
  ): IAutoMovieMotionHumanPartKeepClear<Instant> {
    return {
      type: "keepClear",
      props: {
        regions: ["crown", "forehead", "headBack"],
        obstacle: { type: "surface", frame: props.edge },
        gap: props.margin,
        start: props.start,
        end: props.end,
      },
    };
  }

  /** An edge passed in a crouch. */
  export interface IPass<
    Instant extends string,
  > extends IAutoMovieMotionHumanDuck.IUnder<Instant> {
    /** How the body gets lower: how deep, how far the trunk leans and over what window. */
    by: Omit<IAutoMovieMotionHumanTrunk.ICrouch<Instant>, "phases">;
  }

  /**
   * Pass under an edge in a crouch of a stated depth.
   *
   * A crouch too shallow for this head and this edge is refused.
   *
   * @param props The edge, the interval under it, the kept gap and the crouch.
   * @returns The crouch and the head's clearance.
   */
  export function pass<Instant extends string>(
    { by, ...edge }: IPass<Instant>,
  ): readonly [IAutoMovieMotionHumanPartTrunkCrouch<Instant>, IAutoMovieMotionHumanPartKeepClear<Instant>] {
    return [AutoMovieMotionHumanTrunk.crouch(by), under(edge)];
  }
}
