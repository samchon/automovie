import type { IInstancedTrackPagePlan } from "./IInstancedTrackPagePlan";

/** Complete texture sizing and time-window paging plan for a cohort of tracks. */
export interface IInstancedTrackPagingPlan {
  /** Maximum WebGL 2D texture dimension enforced by the plan. */
  readonly maxTextureSize: number;

  /** Maximum RGBA32F byte budget enforced per page. */
  readonly maxPageBytes: number;

  /** RGBA32F texels required by one frame across all actors in the cohort. */
  readonly texelsPerFrame: number;

  /** Total RGBA32F bytes across all pages. */
  readonly totalBytes: number;

  /** Average GPU texture bytes per actor-second across the cohort. */
  readonly bytesPerActorSecond: number;

  /** Ordered frame-window pages covering every frame with overlapping seam frames. */
  readonly pages: readonly IInstancedTrackPagePlan[];
}
