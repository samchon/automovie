import fs from "node:fs";
import path from "node:path";
import ts from "typescript-compiler";

import type { IScenarioEntry } from "./IScenarioEntry";
import type { IScenarioSelection } from "./IScenarioSelection";

/** Discover canonical scenario names without loading any test modules. A focused
 * request resolves declarations only for IDs mentioned by an include or exclude.
 */
export async function discoverScenarioInventory(
  repository: string,
  selection?: IScenarioSelection,
): Promise<Map<string, IScenarioEntry>> {
  const inventory: Map<string, IScenarioEntry> = new Map();
  const terms: readonly string[] | undefined = selection !== undefined && selection.include.length !== 0
    ? [...selection.include, ...selection.exclude]
    : undefined;
  const packages: fs.Dirent[] = await directory(path.join(repository, "packages"), false);
  const files: string[] = (await Promise.all([
    caseFiles(repository, "test/src/features", /^test_.*\.ts$/u),
    caseFiles(repository, "tooling/test-runner/src/features", /^test_.*\.ts$/u),
    caseFiles(repository, "tooling/test-runner/src/integration", /^test_.*\.tsx?$/u),
    ...packages.filter((entry) => entry.isDirectory()).flatMap((entry) => [
      caseFiles(repository, `packages/${entry.name}/src`, /^test_.*\.test\.tsx?$/u),
      caseFiles(repository, `packages/${entry.name}/test/integration`, /^test_.*\.tsx?$/u),
    ]),
  ])).flat();
  for (const file of files.sort((left, right) => left.localeCompare(right, "en"))) {
    const id: string = path.basename(file).replace(/(?:\.test)?\.tsx?$/u, "");
    if (/\.types\.test\.tsx?$/u.test(file)) continue;
    if (terms !== undefined && !terms.some((term) => id.includes(term))) continue;
    const segments: string[] = file.split(path.sep);
    const kind: IScenarioEntry["kind"] = fileKind(segments);
    if (kind === "unit" && !declaresCase(source(repository, file), id)) continue;
    const candidate: IScenarioEntry = {
      id,
      file,
      owner: segments[0] === "packages" ? segments[1]! : "repository",
      kind,
    };
    const existing: IScenarioEntry | undefined = inventory.get(id);
    if (existing === undefined) inventory.set(id, candidate);
    else if (forwards(repository, existing, candidate)) inventory.set(id, candidate);
    else if (!forwards(repository, candidate, existing))
      throw new Error(`Duplicate scenario ${id}: ${existing.file} and ${file}.`);
  }
  return inventory;
}

async function directory(folder: string, recursive: boolean): Promise<fs.Dirent[]> {
  try {
    return await fs.promises.readdir(folder, { withFileTypes: true, recursive });
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return [];
  }
}

async function caseFiles(repository: string, folder: string, pattern: RegExp): Promise<string[]> {
  const entries: fs.Dirent[] = await directory(path.join(repository, folder), true);
  return entries
    .filter((entry) => entry.isFile() && pattern.test(entry.name))
    .map((entry) => path.relative(repository, path.join(entry.parentPath, entry.name)))
    .filter((file) => !file.split(path.sep).some((segment) => segment.startsWith(".")));
}

function fileKind(segments: string[]): IScenarioEntry["kind"] {
  if (segments[0] === "test") return "legacy";
  if (segments[0] === "tooling")
    return segments[3] === "features" ? "legacy" : "integration";
  return segments[2] === "src" ? "unit" : "integration";
}

function source(repository: string, file: string): ts.SourceFile {
  return ts.createSourceFile(
    file,
    fs.readFileSync(path.join(repository, file), "utf8"),
    ts.ScriptTarget.Latest,
    false,
  );
}

function exportedCase(body: ts.SourceFile, id: string): ts.FunctionDeclaration | undefined {
  return body.statements.find((statement): statement is ts.FunctionDeclaration =>
    ts.isFunctionDeclaration(statement) &&
    statement.name?.text === id &&
    (statement.modifiers?.some((modifier) =>
      modifier.kind === ts.SyntaxKind.ExportKeyword,
    ) ?? false),
  );
}

function declaresCase(body: ts.SourceFile, id: string): boolean {
  return exportedCase(body, id) !== undefined || body.statements.some((statement) => {
    if (ts.isExportDeclaration(statement))
      return statement.exportClause !== undefined &&
        ts.isNamedExports(statement.exportClause) &&
        statement.exportClause.elements.some((element) => element.name.text === id);
    return ts.isVariableStatement(statement) &&
      (statement.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword) ?? false) &&
      statement.declarationList.declarations.some((declaration) =>
        ts.isIdentifier(declaration.name) && declaration.name.text === id,
      );
  });
}

/** A legacy Evidence host can retain its declaration while forwarding the case. */
function forwards(repository: string, legacy: IScenarioEntry, owner: IScenarioEntry): boolean {
  if (legacy.kind !== "legacy" || owner.kind === "legacy") return false;
  const body: ts.SourceFile = source(repository, legacy.file);
  const declaration: ts.FunctionDeclaration | undefined = exportedCase(body, legacy.id);
  const imported: ts.Statement | undefined = body.statements[0];
  if (
    body.statements.length !== 2 || imported === undefined ||
    !ts.isImportDeclaration(imported) ||
    !ts.isStringLiteral(imported.moduleSpecifier) ||
    body.statements[1] !== declaration || declaration?.body?.statements.length !== 1
  ) return false;
  const location: string = path.join(path.dirname(legacy.file), imported.moduleSpecifier.text);
  if (location !== owner.file && location + path.extname(owner.file) !== owner.file)
    return false;
  const bindings: ts.NamedImportBindings | undefined = imported.importClause?.namedBindings;
  if (bindings === undefined || !ts.isNamedImports(bindings) || bindings.elements.length !== 1)
    return false;
  const binding: ts.ImportSpecifier = bindings.elements[0]!;
  if ((binding.propertyName ?? binding.name).text !== owner.id) return false;
  const step: ts.Statement = declaration.body.statements[0]!;
  const expression: ts.Expression | undefined =
    ts.isExpressionStatement(step) || ts.isReturnStatement(step) ? step.expression : undefined;
  return expression !== undefined &&
    ts.isCallExpression(expression) && expression.arguments.length === 0 &&
    ts.isIdentifier(expression.expression) && expression.expression.text === binding.name.text;
}
