/** One texture or colour channel, in corner order before assembly and vertex order after. */
export interface ISheetAttribute {
  readonly name: string;
  readonly size: number;
  readonly values: Float32Array;
}
