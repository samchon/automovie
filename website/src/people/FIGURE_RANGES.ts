/** What the page's inputs take, lowest and highest. It offers adults only. */
export const FIGURE_RANGES: {
  readonly age: readonly [number, number];
  readonly height: readonly [number, number];
  readonly weight: readonly [number, number];
} = {
  age: [18, 90],
  height: [140, 210],
  weight: [40, 150],
};
