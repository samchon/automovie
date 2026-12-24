import type { IAutoMovieRigMaterial } from "@automovie/interface";

/** A measured layer of one side of a pair. */
export interface ILooseLayer {
  /** 0 for the first side of the pair, 1 for the second. */
  readonly side: 0 | 1;

  /** How it gives way. */
  readonly pressed: IAutoMovieRigMaterial.IPressed;
}
