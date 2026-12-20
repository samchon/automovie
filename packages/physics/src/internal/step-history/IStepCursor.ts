/** The one working state of a fixed-step simulation. */
export interface IStepCursor<State> {
  /** The step held, or `Infinity` while no complete step is held. */
  readonly step: number;

  /** Return to step zero. */
  reset(): void;

  /**
   * Copy the held state.
   *
   * @param into A dropped state whose storage the copy may reuse.
   */
  save(into: State | undefined): State;

  /** Take a saved state back as the held one. */
  load(state: State, step: number): void;
}
