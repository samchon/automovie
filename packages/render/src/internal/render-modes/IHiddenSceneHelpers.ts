/** What a guide pass left out of a scene. */
export interface IHiddenSceneHelpers {
  /**
   * The drawn point clouds, lines and sprites that no helper mark explains, by
   * type and name in scene order.
   */
  readonly omitted: readonly string[];

  /** Show again everything the pass hid. */
  readonly restore: () => void;
}
