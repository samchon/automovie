/**
 * What a scene run did, counted over all components and refused transactions.
 * The scene budget can limit each of them but the refusals and iterations.
 */
export interface IAutoMovieRecoverySceneWork {
  /** Registration transactions begun. */
  cameraAttempts: number;

  /** Three-point proposals drawn in all registrations. */
  resectionTrials: number;

  /** New points solved for during growth, including retries. */
  triangulations: number;

  /** Attempted points that returned no qualified finite point. */
  triangulationRefusals: number;

  /** Joint fits begun, including seed completion and repeated closure fits. */
  jointFits: number;

  /** Accepted and rejected iterations of all joint fits that returned. */
  jointIterations: number;
}
