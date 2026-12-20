import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalImpulseEvent,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalSimulation,
} from "@automovie/interface";

/** Completed cache frames and causal substep evidence, without solver state. */
export interface IAutoMoviePhysicsHistory extends IAutoMoviePhysicalSimulation.IPrefix {
  readonly contacts: readonly IAutoMovieContactReceipt[];
  readonly ownership: readonly IAutoMoviePhysicalOwnershipEvent[];
  readonly impulses: readonly IAutoMoviePhysicalImpulseEvent[];
}
