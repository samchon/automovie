/** Named chords between named sites, with the chord that carries the scale. */
export interface IFaceSpanTable {
  /** The chord every other chord is divided by to remove translation, roll and scale. */
  readonly unit: readonly [string, string];

  /** The two sites each chord joins. */
  readonly spans: Readonly<Record<string, readonly [string, string]>>;
}
