import ts from "typescript-compiler";

/**
 * The statements at a source's top level and at the top level of every
 * namespace in it, nested namespaces included, in source order: the
 * declarations a module or a namespace holds as its members.
 *
 * @param source The parsed source.
 */
export function sourceMemberStatements(source: ts.SourceFile): ts.Statement[] {
  const statements: ts.Statement[] = [];
  function read(list: ts.NodeArray<ts.Statement>): void {
    for (const statement of list) {
      statements.push(statement);
      if (!ts.isModuleDeclaration(statement)) continue;
      let body: ts.ModuleBody | undefined = statement.body;
      while (body !== undefined && ts.isModuleDeclaration(body))
        body = body.body;
      if (body !== undefined && ts.isModuleBlock(body)) read(body.statements);
    }
  }
  read(source.statements);
  return statements;
}
