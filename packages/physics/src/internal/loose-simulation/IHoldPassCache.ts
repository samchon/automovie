/** Substep-scoped cache for invariant opening/target data across repeated hold passes. */
export interface IHoldPassCache {
  readonly openings: Map<number, readonly [number, number, number]>;
  readonly targets: Map<
    number,
    {
      readonly fx: number;
      readonly fy: number;
      readonly fz: number;
      readonly wx: number;
      readonly wy: number;
      readonly wz: number;
      readonly w2: number;
    }
  >;
}
