/** A picture mixed into a display composite. */
export interface IDisplayFrame {
  /** Draw the picture onto the cleared canvas. */
  readonly draw: () => void;

  /** Contribution to the composite, in [0, 1]. */
  readonly weight: number;
}
