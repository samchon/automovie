import type {
  IAutoMovieRigSolidGround,
  IAutoMovieVector2,
} from "@automovie/interface";

/** A flat ground, solid without end below its face and within its boundary. */
export interface IClearanceGround {
  readonly type: "ground";
  readonly solid: IAutoMovieRigSolidGround;
  /** World height at `x = z = 0`, then the rise for each metre along x and along z. */
  readonly height: number;
  readonly slopeX: number;
  readonly slopeZ: number;
  /** Metres along the height for each metre straight out of the face. */
  readonly steep: number;
  /** Minimum x and z, then maximum x and z of the outer ring. */
  readonly bounds: readonly [number, number, number, number];
  /** The boundary and behind it the rims of the holes, each point as x and z of the world. */
  readonly rings: readonly (readonly IAutoMovieVector2[])[];
}
