import type ts from "typescript-compiler";

/**
 * A parsed TypeScript source under a package's `src/`, with the nodes the
 * structural cases read, gathered in one walk when it is parsed.
 */
export interface IPackageSourceFile {
  /** The package's folder under `packages/`, such as `motions`. */
  package: string;

  /** The path under the package's `src/`, `/`-separated. */
  path: string;

  /** The parsed source, with a parent on every node but JSDoc's. */
  source: ts.SourceFile;

  /** Every function that can run, as `isSourceFunction` admits, in order. */
  functions: ts.Node[];

  /** Every call expression, in order. */
  calls: ts.CallExpression[];

  /** Every identifier, in order. */
  identifiers: ts.Identifier[];

  /** Every `let` declaration list, in order. */
  lets: ts.VariableDeclarationList[];

  /** Every property signature and class property, in order. */
  properties: (ts.PropertySignature | ts.PropertyDeclaration)[];

  /**
   * Every node whose name is an identifier or a string literal reading
   * `posture` or opening with `prepare`, in order.
   */
  named: ts.Node[];
}
