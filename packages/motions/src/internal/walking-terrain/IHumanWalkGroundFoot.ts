import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanWalkPrint } from "../walk-footprints/IHumanWalkPrint";

/** One foot's print placement on the walked terrain. */
export interface IHumanWalkGroundFoot {
  /**
   * Fit the foot's sole near a point at a heading.
   *
   * @param near The ankle's unfitted position.
   * @param yaw The print's heading, degrees.
   * @returns The fitted ankle and contact, with the rotation when the support tilts.
   */
  place(
    near: IAutoMovieVector3,
    yaw: number,
  ): Omit<IHumanWalkPrint, "side" | "yaw">;
}
