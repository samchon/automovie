import ts from "typescript-compiler";

import type { IPackageSourceFile } from "./IPackageSourceFile";
import { isSourceFunction } from "./isSourceFunction";

/**
 * Parses one package source with parent links, as TSX when its path ends in
 * `.tsx`, and gathers the nodes the structural cases read in one walk.
 *
 * @param pkg The package's folder under `packages/`.
 * @param file The path under the package's `src/`, `/`-separated.
 * @param text The source text.
 */
export function parsePackageSource(
  pkg: string,
  file: string,
  text: string,
): IPackageSourceFile {
  const parsed: IPackageSourceFile = {
    package: pkg,
    path: file,
    source: ts.createSourceFile(
      `packages/${pkg}/src/${file}`,
      text,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    ),
    functions: [],
    calls: [],
    identifiers: [],
    lets: [],
    properties: [],
    named: [],
  };
  function visit(node: ts.Node): void {
    if (ts.isIdentifier(node)) {
      parsed.identifiers.push(node);
      return;
    }
    if (isSourceFunction(node)) parsed.functions.push(node);
    else if (ts.isCallExpression(node)) parsed.calls.push(node);
    else if (
      ts.isVariableDeclarationList(node) &&
      (node.flags & ts.NodeFlags.Let) !== 0
    )
      parsed.lets.push(node);
    if (ts.isPropertySignature(node) || ts.isPropertyDeclaration(node))
      parsed.properties.push(node);
    const name: ts.Node | undefined = (node as { name?: ts.Node }).name;
    if (
      name !== undefined &&
      (ts.isIdentifier(name) || ts.isStringLiteral(name)) &&
      (name.text === "posture" || name.text.startsWith("prepare"))
    )
      parsed.named.push(node);
    ts.forEachChild(node, visit);
  }
  visit(parsed.source);
  return parsed;
}
