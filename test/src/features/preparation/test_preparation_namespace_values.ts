import { TestValidator } from "@nestia/e2e";
import path from "node:path";
import ts from "typescript-compiler";

import type { IPackageSourceFile } from "../internal/IPackageSourceFile";
import type { IPackageSourceViolation } from "../internal/IPackageSourceViolation";
import type { ISourceImportBinding } from "../internal/ISourceImportBinding";
import { describePackageViolations } from "../internal/describePackageViolations";
import { expectNoPackageViolations } from "../internal/expectNoPackageViolations";
import { parsePackageSource } from "../internal/parsePackageSource";
import { readPackageSources } from "../internal/readPackageSources";
import { sourceImports } from "../internal/sourceImports";

/*
 * The value namespaces under one name: the dotted paths below it that are
 * namespaces holding a value, `""` for the name itself.
 */
type IShape = ReadonlySet<string>;

/**
 * A namespace only groups functions and types: no namespace that holds a value
 * is used as a value, passed, assigned, spread, returned, exported as a default
 * or registered in an object or array. Every package's sources are read,
 * public and internal, with no baseline; a namespace holding only types is
 * exempt, since it is no value.
 *
 * A namespace reaches a source by its own declaration at the top level, by a
 * named import from a relative path, or by a named import of a workspace
 * package; nested namespaces are followed through property chains, such as
 * `A.B` passed as an argument. Reading a member, `A.f(…)` or `A.B.x`, and
 * naming it in a type, `typeof A` or `A.IType`, are not value uses. A
 * namespace merged with a function, class, enum or variable of its name is
 * read as that value and not counted. References resolve to their lexical
 * declaration, so shadowing declarations have their own bindings.
 *
 * Scenarios:
 *
 * 1. Hand-written sources report a namespace argument, a nested namespace
 *    assignment, and an imported alias in object properties and spreads.
 *    Member calls, type queries, type-only namespaces and merged functions
 *    retain their exemption. Parameters, locals and nested declarations
 *    using the same name are resolved to their own bindings.
 * 2. No package source uses a namespace as a value.
 */
export async function test_preparation_namespace_values(): Promise<void> {
  // 1. The hand-written sources.
  const owner: IPackageSourceFile = parsePackageSource(
    "motions",
    "striking/internal/punch.ts",
    [
      "export namespace punch {",
      "  export function plan(): number { return 1; }",
      "  export namespace phases { export const READY: number = 0; }",
      "}",
      "export namespace IPunch { export interface IParams { reach: number; } }",
      "export function merged(): number { return 1; }",
      "export namespace merged { export const ONE: number = 1; }",
      "register(punch);",
      "const phases: unknown = punch.phases;",
      "const ready: number = punch.phases.READY + punch.plan();",
      "type IPunchLaw = typeof punch | typeof punch.phases;",
      "register(IPunch, merged);",
      "function parameter(punch: { phases: object }): object {",
      "  return punch.phases;",
      "}",
      "export namespace scoped {",
      "  namespace punch { export const READY: number = 0; }",
      "  register(punch);",
      "}",
    ].join("\n"),
  );
  const reader: IPackageSourceFile = parsePackageSource(
    "motions",
    "lexicon/internal/HumanStrike.ts",
    [
      'import { punch as law } from "../../striking/internal/punch";',
      'import type { IPunch } from "../../striking/internal/punch";',
      "export const STRIKES: object = { punch: law, ...law };",
      "const reach: IPunch.IParams = { reach: law.plan() };",
      "function parameter(law: object): object { return { law }; }",
      "function local(): object {",
      "  const law: object = {};",
      "  return { law, ...law };",
      "}",
      "function property(host: { law: object }): object { return host.law; }",
      "register({ law });",
    ].join("\n"),
  );
  const fixture: IPackageSourceViolation[] = namespaceViolations([
    owner,
    reader,
  ]);
  TestValidator.equals(
    "violations of the hand-written owner",
    describePackageViolations(
      fixture.filter(
        (violation: IPackageSourceViolation): boolean =>
          violation.file === owner,
      ),
    ),
    [
      "8 namespace `punch` used as a value",
      "9 namespace `punch.phases` used as a value",
    ],
  );
  TestValidator.equals(
    "violations of the hand-written reader",
    describePackageViolations(
      fixture.filter(
        (violation: IPackageSourceViolation): boolean =>
          violation.file === reader,
      ),
    ),
    [
      "3 namespace `law` used as a value",
      "3 namespace `law` used as a value",
      "11 namespace `law` used as a value",
    ],
  );

  // 2. The packages.
  expectNoPackageViolations(
    "A namespace is used as a value",
    namespaceViolations(await readPackageSources()),
  );
}

function namespaceViolations(
  files: IPackageSourceFile[],
): IPackageSourceViolation[] {
  // Each source's own top-level value namespaces, then each package's.
  const declared: Map<IPackageSourceFile, Map<string, IShape>> = new Map();
  const packages: Map<string, Map<string, Set<string>>> = new Map();
  const located: Map<string, IPackageSourceFile> = new Map();
  for (const file of files) {
    const shapes: Map<string, IShape> = topNamespaces(file.source);
    declared.set(file, shapes);
    located.set(`${file.package}/${file.path}`, file);
    const pkg: Map<string, Set<string>> = packages.get(file.package) ?? new Map();
    packages.set(file.package, pkg);
    for (const [name, shape] of shapes) {
      const union: Set<string> = pkg.get(name) ?? new Set();
      pkg.set(name, union);
      for (const entry of shape) union.add(entry);
    }
  }
  const candidates: INamespaceUse[] = [];
  const sources: Map<string, ts.SourceFile> = new Map();
  for (const file of files) {
    const bound: Map<string, IShape> = new Map(declared.get(file)!);
    for (const [local, binding] of sourceImports(file.source)) {
      const shape: IShape | undefined = importedShape(
        file,
        binding,
        located,
        declared,
        packages,
      );
      if (shape !== undefined) bound.set(local, shape);
    }
    if (bound.size === 0) continue;
    for (const node of file.identifiers) {
      const shape: IShape | undefined = bound.get(node.text);
      if (shape === undefined || !isReference(node)) continue;
      const used: ts.Node | undefined = valueUse(node, shape);
      if (used === undefined) continue;
      candidates.push({ file, reference: node, used });
      sources.set(file.source.fileName, file.source);
    }
  }
  if (candidates.length === 0) return [];

  const options: ts.CompilerOptions = {
    noResolve: true,
    noLib: true,
    types: [],
  };
  const host: ts.CompilerHost = ts.createCompilerHost(options);
  host.getSourceFile = (fileName: string): ts.SourceFile | undefined =>
    sources.get(fileName);
  host.resolveModuleNameLiterals = (names) =>
    names.map(() => ({ resolvedModule: undefined }));
  const checker: ts.TypeChecker = ts
    .createProgram([...sources.keys()], options, host)
    .getTypeChecker();

  const violations: IPackageSourceViolation[] = [];
  for (const { file, reference, used } of candidates)
    if (readsNamespace(reference, file.source, checker))
      violations.push({
        file,
        node: used,
        detail: `namespace \`${used.getText(file.source)}\` used as a value`,
      });
  return violations;
}

interface INamespaceUse {
  file: IPackageSourceFile;
  reference: ts.Identifier;
  used: ts.Node;
}

/* Check whether the reference reads the declaration indexed for its name. */
function readsNamespace(
  reference: ts.Identifier,
  source: ts.SourceFile,
  checker: ts.TypeChecker,
): boolean {
  const parent: ts.Node = reference.parent;
  const binding: ts.Symbol | undefined =
    ts.isShorthandPropertyAssignment(parent)
      ? checker.getShorthandAssignmentValueSymbol(parent)
      : checker.getSymbolAtLocation(reference);
  return (
    binding?.declarations?.some((declaration: ts.Declaration): boolean => {
      if (ts.isModuleDeclaration(declaration))
        return declaration.parent === source;
      if (!ts.isImportSpecifier(declaration)) return false;
      const statement: ts.Node = declaration.parent.parent.parent;
      return ts.isImportDeclaration(statement) && statement.parent === source;
    }) ?? true
  );
}

/*
 * A source's top-level namespaces that hold a value, by name, less those
 * merged with a value declaration of the same name.
 */
function topNamespaces(source: ts.SourceFile): Map<string, IShape> {
  const shapes: Map<string, Set<string>> = new Map();
  const values: Set<string> = new Set();
  for (const statement of source.statements) {
    if (ts.isModuleDeclaration(statement) && ts.isIdentifier(statement.name)) {
      const shape: Set<string> = shapes.get(statement.name.text) ?? new Set();
      collect(statement, "", shape);
      if (shape.size !== 0) shapes.set(statement.name.text, shape);
    } else if (
      (ts.isFunctionDeclaration(statement) ||
        ts.isClassDeclaration(statement) ||
        ts.isEnumDeclaration(statement)) &&
      statement.name !== undefined
    )
      values.add(statement.name.text);
    else if (ts.isVariableStatement(statement))
      for (const declaration of statement.declarationList.declarations)
        if (ts.isIdentifier(declaration.name)) values.add(declaration.name.text);
  }
  for (const name of values) shapes.delete(name);
  return shapes;
}

/* Adds the paths of the value namespaces at and below a declaration. */
function collect(
  declaration: ts.ModuleDeclaration,
  prefix: string,
  shape: Set<string>,
): boolean {
  const body: ts.ModuleBody | undefined = declaration.body;
  if (body === undefined) return false;
  if (ts.isModuleDeclaration(body)) {
    // `namespace A.B {}` declares `B` inside `A`.
    const inner: string = joined(prefix, body.name.text);
    const holds: boolean = collect(body, inner, shape);
    if (holds) shape.add(prefix);
    return holds;
  }
  if (!ts.isModuleBlock(body)) return false;
  let holds: boolean = false;
  for (const statement of body.statements) {
    if (ts.isModuleDeclaration(statement) && ts.isIdentifier(statement.name)) {
      if (collect(statement, joined(prefix, statement.name.text), shape))
        holds = true;
    } else if (
      ts.isVariableStatement(statement) ||
      ts.isFunctionDeclaration(statement) ||
      ts.isClassDeclaration(statement) ||
      ts.isEnumDeclaration(statement) ||
      ts.isExpressionStatement(statement) ||
      (ts.isImportEqualsDeclaration(statement) && !statement.isTypeOnly)
    )
      holds = true;
  }
  if (holds) shape.add(prefix);
  return holds;
}

function joined(prefix: string, name: string): string {
  return prefix === "" ? name : `${prefix}.${name}`;
}

/*
 * The shape an import binds: the named source's own namespace of that name,
 * or, through an index or a package entry, any namespace of that name its
 * package declares.
 */
function importedShape(
  file: IPackageSourceFile,
  binding: ISourceImportBinding,
  located: Map<string, IPackageSourceFile>,
  declared: Map<IPackageSourceFile, Map<string, IShape>>,
  packages: Map<string, Map<string, Set<string>>>,
): IShape | undefined {
  if (binding.imported === "*" || binding.imported === "default")
    return undefined;
  if (binding.specifier.startsWith(".")) {
    const target: string = path.posix.join(
      file.package,
      path.posix.dirname(file.path),
      binding.specifier,
    );
    for (const candidate of [
      `${target}.ts`,
      `${target}.tsx`,
      `${target}/index.ts`,
    ]) {
      const source: IPackageSourceFile | undefined = located.get(candidate);
      if (source === undefined) continue;
      return (
        declared.get(source)!.get(binding.imported) ??
        packages.get(source.package)!.get(binding.imported)
      );
    }
    return undefined;
  }
  const segments: string[] = binding.specifier.split("/");
  const pkg: string | undefined =
    PACKAGES[
      segments
        .slice(0, binding.specifier.startsWith("@") ? 2 : 1)
        .join("/")
    ];
  return pkg === undefined
    ? undefined
    : packages.get(pkg)?.get(binding.imported);
}

/* Workspace package names by the folder under `packages/` they live in. */
const PACKAGES: Record<string, string> = {
  "@automovie/archetypes": "archetypes",
  automovie: "cli",
  "@automovie/engine": "engine",
  "@automovie/evidence": "evidence",
  "@automovie/human": "human",
  "@automovie/ingest": "ingest",
  "@automovie/interface": "interface",
  "@automovie/motions": "motions",
  "@automovie/recovery": "recovery",
  "@automovie/render": "render",
  "@automovie/template": "template",
  "@automovie/viewer": "viewer",
};

/*
 * Whether an identifier reads a binding: not a declared name, a member name, a
 * type reference, or an import or export specifier.
 */
function isReference(node: ts.Identifier): boolean {
  const parent: ts.Node = node.parent;
  if (ts.isPropertyAccessExpression(parent)) return parent.expression === node;
  if (ts.isShorthandPropertyAssignment(parent)) return true;
  if (
    ts.isQualifiedName(parent) ||
    ts.isTypeReferenceNode(parent) ||
    ts.isTypeQueryNode(parent) ||
    ts.isImportSpecifier(parent) ||
    ts.isExportSpecifier(parent) ||
    ts.isImportClause(parent) ||
    ts.isNamespaceImport(parent) ||
    ts.isImportEqualsDeclaration(parent) ||
    ts.isModuleDeclaration(parent) ||
    ts.isLabeledStatement(parent) ||
    ts.isBreakOrContinueStatement(parent)
  )
    return false;
  if (ts.isBindingElement(parent) && parent.propertyName === node) return false;
  return (parent as { name?: ts.Node }).name !== node;
}

/*
 * The expression that uses a namespace as a value, following the namespace
 * through nested namespaces along a property chain; `undefined` when the
 * chain reads a member or the use is a type.
 */
function valueUse(node: ts.Identifier, shape: IShape): ts.Node | undefined {
  let at: ts.Node = node;
  let prefix: string = "";
  if (!shape.has(prefix)) return undefined;
  while (
    ts.isPropertyAccessExpression(at.parent) &&
    at.parent.expression === at
  ) {
    const next: string = joined(prefix, at.parent.name.text);
    if (!shape.has(next)) return undefined;
    prefix = next;
    at = at.parent;
  }
  const parent: ts.Node = at.parent;
  if (ts.isElementAccessExpression(parent) && parent.expression === at)
    return undefined;
  if (ts.isExpressionWithTypeArguments(parent)) return undefined;
  return at;
}
