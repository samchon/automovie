/**
 * A mesh whose strands keep their light and coverage when they are thinner
 * than a pixel.
 *
 * `AutoMovieRenderStrands.bind` returns it. The caller owns it until `dispose`.
 */
export interface IAutoMovieRenderStrandsObject {
  /**
   * The factor by which the mesh's own morph target widens every strand at
   * present; 1 at first. The offsets describe the strands before it.
   */
  width: number;

  /**
   * Draw the mesh as an ordinary one again and release the materials made for
   * it; idempotent.
   */
  dispose(): void;
}
