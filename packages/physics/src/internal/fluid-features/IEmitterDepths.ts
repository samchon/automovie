/** The depths of the emitters' cells of one domain at its solved steps. */
export interface IEmitterDepths {
  /** Solve up to a step, and give it or the last one before it that can be reached. */
  readonly reach: (step: number) => number;

  /** Metres of fluid in the cell of an emitter at a step, or at the last one that can be reached. */
  readonly depthAt: (cell: number, step: number) => number;
}
