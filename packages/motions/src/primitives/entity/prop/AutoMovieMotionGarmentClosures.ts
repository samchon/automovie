import type { IAutoMovieMotionMovementClothClosure } from "@automovie/interface";

/** Bind ordered closure strokes to the garment sites and mechanism. */
export namespace AutoMovieMotionGarmentClosures {
  /** Bind ordered closure strokes to the garment sites and mechanism. */
  export function prepare(
    props: Omit<IAutoMovieMotionMovementClothClosure, "type">,
  ): IAutoMovieMotionMovementClothClosure {
    return { ...props, type: "clothClosure" };
  }
}

