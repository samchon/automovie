/**
 * How a cartoon draws one mesh, said by the maker of the mesh, who knows what
 * it is.
 *
 * A mesh without one is a `surface` with its own normals. No other drawing
 * reads this.
 */
export interface IAutoMovieRenderCartoonForm {
  /**
   * What the mesh stands for:
   *
   * - `surface`: a body with a skin of its own, shaded and outlined;
   * - `mass`: many pieces that read as one body, such as hair, fur or a crown of
   *   leaves. Its cut-outs join into tufts, it is shaded as the ellipsoid of its
   *   bounds and only the whole is outlined;
   * - `flat`: a surface without shading of its own, such as an eyeball, which
   *   still takes cast shadows and a highlight;
   * - `ink`: marks drawn in one dark colour without an outline, such as brows;
   * - `omit`: detail that a cartoon leaves out, such as single loose hairs.
   */
  form: "surface" | "mass" | "flat" | "ink" | "omit";

  /**
   * Length over which the normals of a `surface` are averaged, metres, so that
   * small relief does not break the edge of a shadow into spots, and its creases
   * draw no lines. Omission keeps the mesh's own normals and draws its creases.
   *
   * @minimum 0
   */
  smoothing?: number;
}
