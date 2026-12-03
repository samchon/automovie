import ts from "typescript-compiler";

import type { IPackageSourceFile } from "./IPackageSourceFile";

/**
 * Parses one package source, as TSX when its path ends in `.tsx`, and in one
 * walk sets each node's parent and gathers the nodes the structural cases
 * read. JSDoc nodes get no parent; the cases read comments from the text.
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
    // The walk below sets the parents, so the parser's own pass is skipped.
    source: ts.createSourceFile(
      `packages/${pkg}/src/${file}`,
      text,
      ts.ScriptTarget.Latest,
      false,
      file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    ),
    functions: [],
    calls: [],
    identifiers: [],
    lets: [],
    properties: [],
    named: [],
  };
  let owner: ts.Node = parsed.source;
  function adopt(child: ts.Node): void {
    (child as { parent: ts.Node }).parent = owner;
    visit(child);
  }
  function visit(node: ts.Node): void {
    // Index selected node kinds and continue the walk for every other kind.
    switch (node.kind as number) {
      case ts.SyntaxKind.Identifier:
        parsed.identifiers.push(node as ts.Identifier);
        return;
      case ts.SyntaxKind.CallExpression:
        parsed.calls.push(node as ts.CallExpression);
        break;
      case ts.SyntaxKind.VariableDeclarationList:
        if ((node.flags & ts.NodeFlags.Let) !== 0)
          parsed.lets.push(node as ts.VariableDeclarationList);
        break;
      case ts.SyntaxKind.PropertySignature:
      case ts.SyntaxKind.PropertyDeclaration:
        parsed.properties.push(
          node as ts.PropertySignature | ts.PropertyDeclaration,
        );
        break;
      case ts.SyntaxKind.FunctionDeclaration:
      case ts.SyntaxKind.FunctionExpression:
      case ts.SyntaxKind.ArrowFunction:
      case ts.SyntaxKind.MethodDeclaration:
      case ts.SyntaxKind.GetAccessor:
      case ts.SyntaxKind.SetAccessor:
      case ts.SyntaxKind.Constructor:
        parsed.functions.push(node);
        break;
      default:
        break;
    }
    const name: ts.Node | undefined = (node as ts.NamedDeclaration).name;
    if (
      name !== undefined &&
      (ts.isIdentifier(name) || ts.isStringLiteral(name)) &&
      (name.text === "posture" || name.text.startsWith("prepare"))
    )
      parsed.named.push(node);
    const outer: ts.Node = owner;
    owner = node;
    ts.forEachChild(node, adopt);
    owner = outer;
  }
  visit(parsed.source);
  return parsed;
}
