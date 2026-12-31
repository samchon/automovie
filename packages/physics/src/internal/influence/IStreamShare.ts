/** The factor of the mean stream by the way along it and the height above the surface, both in metres, and the second. */
export interface IStreamShare {
  (along: number, height: number, second: number): number;

  /**
   * Four numbers for each gust: its amplitude as a share of the mean speed, its radians per metre along the stream, its radians
   * per second and its phase. Empty for a steady stream.
   */
  readonly harmonics: ArrayLike<number>;
}
