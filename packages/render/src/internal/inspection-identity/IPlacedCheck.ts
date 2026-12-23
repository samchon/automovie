/** One check of a placed scene, as its obligations report it. */
export interface IPlacedCheck {
  /** The name its findings and its coverage carry. */
  readonly name: string;

  /**
   * Whether a scene is expected to supply it, so that its absence is reported as
   * optional coverage without support.
   */
  readonly expected: boolean;
}
