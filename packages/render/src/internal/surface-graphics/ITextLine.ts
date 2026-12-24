/** One set line of a text. */
export interface ITextLine {
  /** The characters in reading order, without the spaces it was broken at. */
  readonly text: string;

  /** The direction of its paragraph. */
  readonly direction: "ltr" | "rtl";
}
