/** The curves and border lines of a height that hang together at it. */
export interface IRecoveryLevelGroup {
  /** Curves that come from below, by their place in the list. */
  below: number[];

  /** Curves that go on above, by their place in the list. */
  above: number[];

  /** Faces that lie in the plane. */
  faces: number[];

  /** Border lines of the mesh that lie in the plane, by their place in the list. */
  borders: number[];

  /**
   * What happens at the height. A `pass` goes on unchanged, a `tip` is the
   * point of a cone, and anything else is a `change`.
   */
  kind: "pass" | "tip" | "change";
}
