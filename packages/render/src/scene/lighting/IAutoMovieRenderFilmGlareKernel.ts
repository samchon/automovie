/** One glare kernel as the final pass blurs it. */
export interface IAutoMovieRenderFilmGlareKernel {
  /** The kernel's share of the spread energy. */
  weight: number;

  /** Pyramid level blurred at: the frame reduced by `2^level` on each side. */
  level: number;

  /** Blurs along one line each, one after another. */
  blurs: IAutoMovieRenderFilmGlareKernel.IBlur[];
}
export namespace IAutoMovieRenderFilmGlareKernel {
  /** One pass of a kernel. */
  export interface IBlur {
    /** Step from a tap to the next in level pixels, to the right. */
    x: number;

    /** The same upwards. */
    y: number;

    /**
     * Tap weights at whole steps, centre first; the centre plus twice the rest
     * sums to one.
     */
    weights: number[];
  }
}
