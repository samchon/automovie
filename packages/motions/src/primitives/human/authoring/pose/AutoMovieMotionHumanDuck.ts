import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanDuck,
  IAutoMovieMotionHumanPartKeepClear,
} from "@automovie/interface";

/** Declares the head passing under something it would otherwise strike. */
export namespace AutoMovieMotionHumanDuck {
  /**
   * The joints a duck bows, from the lower spine to the head.
   *
   * @returns A fresh list of the bones.
   */
  export function bowJoints(): AutoMovieHumanoidBone[] {
    return ["spine", "chest", "upperChest", "neck", "head"];
  }

  /**
   * Keep the head below an edge while the body passes it: a low lintel, a car's
   * roof rail, a branch.
   *
   * Another part moves the body under the edge. For a crouch with no edge to
   * clear use `AutoMovieMotionHumanTrunk.crouch`.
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
}
