/** One time-window page of a packed RGBA32F instanced track texture. */
export interface IInstancedTrackPagePlan {
  /** Zero-based page index. */
  readonly page: number;

  /** Inclusive first frame index stored in this page. */
  readonly startFrame: number;

  /** Inclusive last frame index stored in this page. */
  readonly endFrame: number;

  /** Frame count stored in this page (`endFrame - startFrame + 1`). */
  readonly frameCount: number;

  /**
   * Texture width in RGBA32F texels (always a multiple of 2).
   *
   * @multipleOf 2
   */
  readonly width: number;

  /** Texture height in RGBA32F texels. */
  readonly height: number;

  /** GPU byte size of this page's RGBA32F texture (`width * height * 16`). */
  readonly bytes: number;

  /** Starting texel offset within this page for each actor, in actor order. */
  readonly actorBaseTexels: readonly number[];
}
