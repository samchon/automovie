import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanWalkableFloor,
} from "@automovie/interface";

import { floorPlace } from "../../../../internal/play/floorPlace";

/** Declares routes that keep to a floor with edges, holes and solids. */
export namespace AutoMovieMotionHumanNavigation {
  /** A walk to a point of a walkable floor. */
  export interface IWalkPath {
    /** The floor, with its edges, holes and solids. */
    floor: IAutoMovieMotionHumanWalkableFloor;

    /** The destination on the floor: world metres, or a frame such as the site of a mark. */
    to: floorPlace.Place;
  }

  /**
   * Go from the entered stance to a place on the floor, round whatever is in the way.
   *
   * @todo Waits for the engine to plan a route over a floor with holes and solids.
   *   Until then a travel that is given this floor is refused. The declaration
   *   stays as it is.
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
    return { target: floorPlace(props.to), within: props.floor };
  }
}
