import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFrameReader } from "./IFrameReader";
import type { IWaveChange } from "./IWaveChange";
import type { IWaveReader } from "./IWaveReader";

/** The surface that carries a fluid. */
export interface IFluidSurface {
  /** Horizontal footprint and fixed lower boundary of a selected water. */
  readonly volume?: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid["volume"];

  /** Writes the frame that carries it. */
  readonly read: IFrameReader;

  /** Turns that frame into the plane of its waves near a place, or `null` for a plain surface. */
  readonly wave: IWaveReader | null;

  /** Prepares how fast the waves can change, or gives `null` where nothing bounds that. Absent where nobody tells. */
  readonly change?: () => IWaveChange | null;
}
