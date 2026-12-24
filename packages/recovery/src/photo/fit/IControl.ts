/** One editable setting of a body program, beside the estimate it started from. */
export interface IControl {
  /** The setting's name in the program that reads the document. */
  modifier: string;
  initial: number;
  error: number;
  value: number;
}
