/**
 * One step of the depth-first walk that flattens nested aggregate failures:
 * entering a cause, or leaving an aggregate whose members were all visited.
 */
export interface IFailureVisit {
  /** Cause entered, or aggregate left. */
  error: unknown;

  /** Whether this step leaves an aggregate rather than entering a cause. */
  leave: boolean;
}
