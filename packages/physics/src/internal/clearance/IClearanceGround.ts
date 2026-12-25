import type { IAutoMovieRigSolidGround } from "@automovie/interface";

/** A flat ground, solid without end below its face and within its boundary. */
export interface IClearanceGround {
  readonly type: "ground";
  readonly solid: IAutoMovieRigSolidGround;
  /** World height at `x = z = 0`, then the rise for each metre along x and along z. */
  readonly height: number;
  readonly slopeX: number;
  readonly slopeZ: number;
}
