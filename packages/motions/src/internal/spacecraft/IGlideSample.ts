/** One analytic position on a cabin transfer's clock. */
export interface IGlideSample {
  /** The read time clamped to the transfer, seconds. */
  time: number;

  /** The ratio through the coast alone, held at its ends. */
  ratio: number;

  /** Root displacement from departure, metres. */
  travel: number;

  /** Symmetric opening share with zero slope at both rail contacts. */
  open: number;
}
