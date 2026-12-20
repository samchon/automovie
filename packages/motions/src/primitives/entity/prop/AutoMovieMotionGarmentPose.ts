import type { IAutoMovieMotionMovementClothFollow } from "@automovie/interface";

/** Attach a cloth patch or fitted layer to its wearer. */
export namespace AutoMovieMotionGarmentPose {
  /** Attach a cloth patch or fitted layer to its wearer. */
  export function follow(
    props: Omit<IAutoMovieMotionMovementClothFollow, "type">,
  ): IAutoMovieMotionMovementClothFollow {
    return { ...props, type: "clothFollow" };
  }
}

