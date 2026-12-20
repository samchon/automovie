/** Start vector and prepared increment readers of an adaptive step. */
export interface IDenseReader {
  x: number[];
  increments: readonly ((u: number) => number)[];
}
