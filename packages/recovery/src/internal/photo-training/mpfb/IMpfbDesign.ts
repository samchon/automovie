/** The parts of a target library one body model is built from. */
export interface IMpfbDesign {
  /** OBJ group that holds the body itself. */
  readonly group: string;

  /** Expected body topology, which tells a different or partial checkout. */
  readonly faces: number;
  readonly vertices: number;

  /** Macro axes in parameter order, by their name in the macro table. */
  readonly axes: readonly string[];

  /** Factors held at one weight while the axes vary. */
  readonly fixed: Readonly<Record<string, number>>;

  /** Target folders in accumulation order, with the number of files each one holds. */
  readonly folders: readonly { readonly path: string; readonly files: number }[];
}
