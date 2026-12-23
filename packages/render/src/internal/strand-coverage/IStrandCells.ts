/** The uniform cells both materials of a mesh of strands read. */
export interface IStrandCells {
  /** The factor by which a morph target widens every strand. */
  readonly automovieStrandWidth: { value: number };

  /** Height of the raster being drawn, pixels. */
  readonly automovieStrandViewport: { value: number };
}
