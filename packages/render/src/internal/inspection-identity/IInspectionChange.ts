/** One change an inspection makes to a scene. */
export interface IInspectionChange {
  /** The operation that makes it, which a refusal names. */
  readonly id: string;

  /** What it changes, as bits of `AutoMovieRenderInspectionEffect`. */
  readonly effects: number;

  /** Put back everything it changed. */
  readonly restore: () => void;

  /**
   * Whether it changed anything so far, as a pattern that matches nothing does
   * not. Omission means it did.
   */
  readonly active?: () => boolean;
}
