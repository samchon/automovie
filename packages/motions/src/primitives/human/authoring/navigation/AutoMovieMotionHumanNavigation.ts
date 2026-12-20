import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanWalkableFloor,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Declares routes that keep to a floor with edges, holes and solids. */
export namespace AutoMovieMotionHumanNavigation {
  /** A walk to a point of a walkable floor. */
  export interface IWalkPath {
    /** The floor, with its edges, holes and solids. */
    floor: IAutoMovieMotionHumanWalkableFloor;

    /** The destination on the floor, in world metres. */
    to: IAutoMovieVector3;
  }

  /**
   * Go from the entered stance to a floor point, round whatever is in the way.
   *
   * Add the result to the inputs of `AutoMovieMotionHumanBase.travel`. State a
   * crossing of an obstacle or a gap as an action of its own.
   *
   * @param props The floor and the destination.
   * @returns The destination and the floor the route keeps to.
   */
  export function walkPath(
    props: IWalkPath,
  ): Pick<IAutoMovieMotionHumanBase.IRoute, "target" | "within"> {
    return {
      target: {
        type: "world",
        transform: { position: props.to, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      within: props.floor,
    };
  }
}
