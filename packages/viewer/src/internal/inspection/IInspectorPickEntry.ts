/** The inspector text and markers for one requested pick. */
export interface IInspectorPickEntry {
  /**
   * The point's 1-based order, written on its marker.
   */
  label: string;

  /**
   * The marker's left offset as a CSS percentage of the picture's width.
   */
  left: string;

  /**
   * The marker's top offset as a CSS percentage of the picture's height.
   */
  top: string;

  /**
   * The point's fractions as written.
   */
  point: string;

  /**
   * One line per hit, nearest first; null while no pick answers the point.
   */
  hits: string[] | null;

  /**
   * Paths of drawn meshes the pick could not read.
   */
  skipped: string[];
}
