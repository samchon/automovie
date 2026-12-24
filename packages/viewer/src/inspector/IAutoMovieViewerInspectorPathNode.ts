/**
 * One name in the tree of a subject's identity paths, as the selection panel
 * lists it.
 */
export interface IAutoMovieViewerInspectorPathNode {
  /**
   * The last name of the path, or the empty string for the empty path of an
   * object with no named ancestor.
   */
  name: string;

  /** The names from the scene down to this node, joined by `/`. */
  path: string;

  /**
   * The pattern that selects this node and everything beneath it, and nothing
   * else, whatever its names hold.
   */
  pattern: string;

  /**
   * Whether an object or mark sits at exactly this path, rather than only
   * beneath it.
   */
  drawn: boolean;

  /** How many objects and marks sit at exactly this path. */
  objects: number;

  /** The nodes one name deeper, in the order their paths first appeared. */
  children: IAutoMovieViewerInspectorPathNode[];
}
