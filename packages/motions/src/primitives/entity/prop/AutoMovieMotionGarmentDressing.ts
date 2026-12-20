import type { IAutoMovieMotionMovementClothDressing } from "@automovie/interface";

/** Bind the garment supports and limb passages on the film clock. */
export namespace AutoMovieMotionGarmentDressing {
  /** Bind the garment supports and limb passages on the film clock. */
  export function prepare(
    props: Omit<IAutoMovieMotionMovementClothDressing, "type">,
  ): IAutoMovieMotionMovementClothDressing {
    return { ...props, type: "clothDressing" };
  }
}

