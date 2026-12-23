/** A ridge regression from scale-free chords to the fraction each corrected chord loses. */
export interface IFaceCoefficients {
  /** Mean of each input over the training faces. */
  readonly mean: readonly number[];
  /** Standard deviation of each input, with unit scale for constant inputs. */
  readonly scale: readonly number[];
  /** Mean lost fraction of each corrected chord. */
  readonly intercept: readonly number[];
  /** One row per corrected chord and one column per input. */
  readonly weights: readonly (readonly number[])[];
  /** The largest loss seen in training, beyond which the model abstains. */
  readonly maximum: readonly number[];
  /** Whether the correction improved on both baselines on reserved faces. */
  readonly enabled: readonly boolean[];
}
