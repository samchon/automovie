/** A retirement that failed, with its original cause. */
export interface IResourceRetirementFailure {
  success: false;
  error: unknown;
}
