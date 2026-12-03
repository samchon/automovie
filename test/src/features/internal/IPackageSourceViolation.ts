import type ts from "typescript-compiler";

import type { IPackageSourceFile } from "./IPackageSourceFile";

/** A structural rule's violation at one node of a package source. */
export interface IPackageSourceViolation {
  /** The source holding the violation. */
  file: IPackageSourceFile;

  /** The node the violation is reported at. */
  node: ts.Node;

  /** What the node does that the rule forbids. */
  detail: string;
}
