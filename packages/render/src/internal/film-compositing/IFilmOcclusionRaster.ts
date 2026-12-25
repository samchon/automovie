/** The raster and accumulation sample an occlusion measurement is made at. */
export interface IFilmOcclusionRaster {
  /** Beauty raster width in pixels. */
  width: number;

  /** Beauty raster height in pixels. */
  height: number;

  /** Accumulation sample index; 0 for a single sample. */
  sample: number;

  /** Samples that the picture is the mean of; one when absent. */
  samples?: number;
}
