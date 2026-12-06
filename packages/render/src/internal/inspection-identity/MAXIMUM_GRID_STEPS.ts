/**
 * Most grid steps along one axis: 1 km at 1 m or 100 m at 0.1 m, which keeps a
 * mistyped rectangle or step from building millions of lines.
 */
export const MAXIMUM_GRID_STEPS: number = 1_000;
