import type { AutoMovieHumanLimb } from "@automovie/interface";

export namespace ReadHumanSegmentLeafData {
  /*
   * The arms, placed at the anchor trajectory (`readHumanSegmentAnchors`) where the
   * plan's own trajectory does not place them.
   */
  export const ARMS: readonly AutoMovieHumanLimb[] = ["leftArm", "rightArm"];
}
