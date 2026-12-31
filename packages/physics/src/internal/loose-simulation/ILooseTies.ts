import type { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** What the ties of one body do from an instant on, until one of them engages, lets go or goes on. */
export interface ILooseTies {
  /** What each coupling remembers, in the order of the rig. */
  readonly states: readonly AutoMovieGeometryRigRoomOperations.ITieState[];

  /** The rig with plain couplings alone, as these states make it. It is the rig itself where no tie can change. */
  readonly rig: IAutoMovieResolvedRig;
}
