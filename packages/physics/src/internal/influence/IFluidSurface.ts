import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFrameReader } from "./IFrameReader";

/** The surface that carries a fluid. */
export interface IFluidSurface {
  /** Horizontal footprint and fixed lower boundary of a selected water. */
  readonly volume?: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid["volume"];

  /** Writes the frame that carries it. */
  readonly read: IFrameReader;

  /** Turns that frame into the plane of its waves near a place, or `null` for a plain surface. */
  readonly wave:
    | ((second: number, place: readonly number[], frame: Float64Array) => void)
    | null;
}
