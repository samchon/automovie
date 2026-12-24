import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A place on the floor as the frame a travel arrives at.
 *
 * @param place World metres, or a frame such as the site of a mark.
 * @returns The frame, unturned for a bare point.
 */
export function floorPlace(
  place: floorPlace.Place,
): IAutoMovieMotionFrameTarget {
  return "type" in place
    ? place
    : {
        type: "world",
        transform: { position: place, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      };
}

/** Companion types of {@link floorPlace}. */
export namespace floorPlace {
  /** World metres, or a frame of the scene that keeps the place when the scene is moved. */
  export type Place = IAutoMovieVector3 | IAutoMovieMotionFrameTarget;
}
