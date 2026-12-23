/** The inspector text for one requested pick. */
export interface IInspectorPickEntry {
  /** The point's 1-based order, written on its marker. */
  label: string;

  /** The point's fractions as written. */
  point: string;

  /** The hits, nearest first; null while no pick answers the point. */
  hits: IInspectorPickHit[] | null;

  /** Paths of drawn meshes the pick could not read. */
  skipped: string[];

  /** What an owner of an object failed to tell of a hit, and why. */
  failures: string[];
}

/** One surface under a picked point. */
interface IInspectorPickHit {
  /** Its inspection path. */
  path: string;

  /** What is known of it, one line each. */
  rows: string[];
}
