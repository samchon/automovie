import ts from "typescript-compiler";

import type { ISourceImportBinding } from "./ISourceImportBinding";

/**
 * The value bindings a source imports, by local name: `import type` and `type`
 * specifiers bind no value and are left out.
 *
 * @param source The parsed source.
 */
export function sourceImports(
  source: ts.SourceFile,
): Map<string, ISourceImportBinding> {
  const bindings: Map<string, ISourceImportBinding> = new Map();
  for (const statement of source.statements) {
    if (
      !ts.isImportDeclaration(statement) ||
      !ts.isStringLiteral(statement.moduleSpecifier)
    )
      continue;
    const clause: ts.ImportClause | undefined = statement.importClause;
    if (clause === undefined || clause.isTypeOnly) continue;
    const specifier: string = statement.moduleSpecifier.text;
    if (clause.name !== undefined)
      bindings.set(clause.name.text, { imported: "default", specifier });
    const named: ts.NamedImportBindings | undefined = clause.namedBindings;
    if (named === undefined) continue;
    if (ts.isNamespaceImport(named)) {
      bindings.set(named.name.text, { imported: "*", specifier });
      continue;
    }
    for (const element of named.elements)
      if (!element.isTypeOnly)
        bindings.set(element.name.text, {
          imported: (element.propertyName ?? element.name).text,
          specifier,
        });
  }
  return bindings;
}
