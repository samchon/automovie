/** How a stream differs from its mean speed, by the height, the way along it and the second. */
export interface IWindShare {
  /**
   * Four numbers for each gust: its amplitude as a share of the mean speed, its radians per metre
   * along the stream, its radians per second and its phase at the origin at second 0. Empty where
   * the stream is steady.
   */
  readonly harmonics: ArrayLike<number>;

  /** The factor of the mean speed at a height in metres, 0 at the ground and below under shear. */
  readonly grow: (height: number) => number;

  /** The factor of the gusts at the metres along the stream and a second, 1 where it is steady. */
  readonly swell: (along: number, second: number) => number;
}
