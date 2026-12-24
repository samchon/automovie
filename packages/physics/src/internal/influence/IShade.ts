/** A body that lies in the lee of another one. */
export interface IShade {
  /** Second at which it was read first. */
  readonly second: number;

  /** Place in the list of the body that meets the stream first. */
  readonly front: number;

  /** Place of the one behind it. */
  readonly back: number;
}
