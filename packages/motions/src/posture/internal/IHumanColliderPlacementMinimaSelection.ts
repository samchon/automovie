/*
 * Actual copied name membership; callers cannot supply the numerical group
 * lists.
 */
export interface IHumanColliderPlacementMinimaSelection {
  /*
   * Number of groups, including empty groups.
   */
  count: number;

  /*
   * Original ascending group indices for each actual selected bone name.
   */
  membership: ReadonlyMap<string, readonly number[]>;
}
