/** Texture sizing and paging limits for an instanced polygon track cohort. */
export interface IInstancedPolygonTracksOptions {
  /** Maximum WebGL 2D texture dimension (`4096` by default). */
  readonly maxTextureSize?: number;

  /** Maximum GPU RGBA32F byte budget per time-window page (`64 MiB` by default). */
  readonly maxPageBytes?: number;
}
