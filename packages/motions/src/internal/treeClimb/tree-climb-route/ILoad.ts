/**
 * Where a hold loads a branch.
 */
export interface ILoad {
  /**
   * The branch, from 0.
   */
  index: number;

  /**
   * Metres out from the trunk face.
   */
  out: number;
}
