import type { IAutoMovieVector3 } from "@automovie/interface";

/** One point through which a support carries a body. A patch is several points. */
export interface ISupportContact {
  /** World position, metres. */
  readonly point: IAutoMovieVector3;

  /** Unit world direction out of the support, towards the body. */
  readonly normal: IAutoMovieVector3;

  /**
   * Coulomb coefficient. The force leans at most `atan(friction)` from the
   * normal. `Infinity` is a contact that never slides.
   *
   * @minimum 0
   */
  readonly friction: number;

  /**
   * Greatest force that holds the body back towards the support, newtons.
   *
   * Zero is a bare contact, which only pushes. A closed grip or a hooked knee
   * holds back, and what it presses adds to its friction, so its forces are
   * those of the bare contact moved by the pull. `Infinity` is a grip without a
   * declared strength.
   *
   * @minimum 0
   */
  readonly pull: number;
}
