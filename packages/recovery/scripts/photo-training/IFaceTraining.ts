/** What a face correction reads, what it corrects and how strongly it is held back. */
export interface IFaceTraining {
  /** Chords to read, by their name in the span table. */
  readonly inputs: readonly string[];

  /** Chords to correct, by their name in the span table. */
  readonly axes: readonly string[];

  /** Observations of a zero slope each standardized input starts from. */
  readonly penalty: number;
}
