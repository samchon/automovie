/**
 * One part of a rigid assembly record: its uuid and built placement.
 */
export interface IAssemblyPart {
  /**
   * The part object's uuid.
   */
  readonly uuid: string;

  /**
   * Its placement relative to the root at build time, column-major.
   */
  readonly built: readonly number[];
}
