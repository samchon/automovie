/**
 * One active or failed installation's restoration record.
 */
export interface IRetirement {
  /**
   * The restoration of the installation's swaps and created materials.
   */
  run: () => void;

  /**
   * Whether the restoration is still running.
   */
  active: boolean;

  /**
   * The refusal a later pass receives.
   */
  error: unknown;
}
