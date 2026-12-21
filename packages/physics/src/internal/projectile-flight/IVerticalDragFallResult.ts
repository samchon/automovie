/** Closed-form 1-D vertical quadratic-drag flight solution. */
export interface IVerticalDragFallResult {
  readonly seconds: number;
  readonly drag: {
    readonly terminal: number;
    readonly coefficient: number;
    readonly rise: number;
    readonly ascent: number;
  };
}
