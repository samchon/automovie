/** What the colour attachment that a renderer draws into can hold. */
export interface IAutoMovieRenderFramebufferStorage {
  /** Whether the attachment converts linear values to sRGB when written. */
  readonly encoding: "linear" | "srgb";

  /** Whether channels hold fractions of one or floating-point numbers. */
  readonly kind: "normalized" | "float";

  /** Bits of the red, green, blue and alpha channels; no alpha is zero. */
  readonly bits: readonly [number, number, number, number];

  /**
   * Largest distance between two neighbouring values a colour channel can hold
   * between zero and one. A picture of 256 levels keeps all of them while it is
   * at most 1/255; noise that hides the levels has this size.
   */
  readonly step: number;

  /** The same distance for alpha, or null when the attachment has none. */
  readonly alphaStep: number | null;

  /** Largest value every colour channel can hold. Greater ones are lost. */
  readonly largest: number;
}
