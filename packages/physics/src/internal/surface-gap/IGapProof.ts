import type { AutoMoviePhysicsSurfaceGap } from "../../services/AutoMoviePhysicsSurfaceGap";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";

/** A proof with the surfaces at the places for which it was made. `proveGap` makes every one. */
export interface IGapProof extends AutoMoviePhysicsSurfaceGap.IProof {
  /** The first surface. */
  readonly a: ICrossingSlot;

  /** The other one. */
  readonly b: ICrossingSlot;
}
