import { TestValidator } from "@nestia/e2e";
import ts from "typescript-compiler";

import type { IPackageSourceFile } from "../internal/IPackageSourceFile";
import type { IPackageSourceViolation } from "../internal/IPackageSourceViolation";
import type { ISourceImportBinding } from "../internal/ISourceImportBinding";
import { describePackageViolations } from "../internal/describePackageViolations";
import { expectNoPackageViolations } from "../internal/expectNoPackageViolations";
import { isSourceFunction } from "../internal/isSourceFunction";
import { parsePackageSource } from "../internal/parsePackageSource";
import { readPackageSources } from "../internal/readPackageSources";
import { sourceEntityChain } from "../internal/sourceEntityChain";
import { sourceImports } from "../internal/sourceImports";
import { stripSourceExpression } from "../internal/stripSourceExpression";

/*
 * A function whose name opens with one of these words prepares: it solves,
 * fits, searches or plans. `solved` or `planar` does not match.
 */
const PREPARING: RegExp = /^(?:solve|fit|search|plan|prepare)(?![a-z0-9])/;

/* The names a sampled function gives its time parameter. */
const TIMES: ReadonlySet<string> = new Set(["t", "time", "seconds", "at", "now"]);

/**
 * A prepared motion's sampling only reads what was prepared. The check scans
 * every package for preparing calls in timed reads and lazy caches in
 * returned closures.
 *
 * A sampled function is a nested function whose first parameter is named `t`,
 * `time`, `seconds`, `at` or `now` and typed `number`. An inline callback to a
 * synchronous array iteration inherits the enclosing phase. A preparing call
 * uses an imported name or member beginning with `solve`, `fit`, `search`,
 * `plan` or `prepare`. An assignment to a captured `let` whose type admits
 * `undefined` counts when the closure can escape through a returned value.
 * Calls with unknown execution timing and opaque return values remain
 * candidates.
 *
 * Scenarios:
 *
 * 1. A hand-written source reports preparing calls in returned and opaque
 *    readers and writes to their captured caches. It accepts synchronous key
 *    preparation, read-local data and assignments to shadowed bindings.
 * 2. No package source calls a preparing function at sample time or fills a
 *    lazy cache from a closure.
 */
export async function test_preparation_sampling_reads_prepared(): Promise<void> {
  // 1. The hand-written source.
  const fixture: IPackageSourceFile = parsePackageSource(
    "motions",
    "striking/internal/fixture.ts",
    [
      'import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";',
      'import { solveArm as arm } from "./solveArm";',
      "export function plan(input: number): (t: number) => number {",
      "  const fixed: number = AutoMovieMotionHumanReach.solve(input);",
      "  let cache: number | undefined;",
      "  let count: number | undefined;",
      "  count = 1;",
      "  process.on(\"exit\", (): void => { count = 2; });",
      "  return (t: number): number => {",
      "    cache ??= fixed * count!;",
      "    return AutoMovieMotionHumanReach.solve(t) + arm(t) + AutoMovieMotionHumanReach.solved(t) + cache;",
      "  };",
      "}",
      "export function sample(t: number): number {",
      "  return AutoMovieMotionHumanReach.solve(t);",
      "}",
      "export function hold(input: number): () => number {",
      "  let held: number | undefined;",
      "  function read(): number {",
      "    held ??= input;",
      "    return held;",
      "  }",
      "  return read;",
      "}",
      "export function prepare(times: readonly number[]): { keys: readonly number[]; at: (t: number) => number } {",
      "  let previous: number | undefined;",
      "  const keys = times.slice().map((time: number) => {",
      "    previous = arm(time);",
      "    return previous;",
      "  });",
      "  let shadowed: number | undefined;",
      "  let readCache: number | undefined;",
      "  const read = (t: number): number => {",
      "    let shadowed: number | undefined;",
      "    shadowed ??= t;",
      "    readCache ??= t;",
      "    return keys[t]! + shadowed + readCache + times.map((time: number) => arm(time))[0]!;",
      "  };",
      "  const alias = read;",
      "  return { keys, at: alias };",
      "}",
      "export function mapped(times: readonly number[]): readonly (() => number)[] {",
      "  let bound: number | undefined;",
      "  return times.map((time: number) => (): number => (bound ??= time));",
      "}",
      "declare const deferred: { map(read: (time: number) => number): () => number };",
      "export function opaque(): () => number {",
      "  let retained: number | undefined;",
      "  return deferred.map((time: number): number => (retained ??= arm(time)));",
      "}",
      "export function local(arm: (t: number) => number): (t: number) => number {",
      "  return (t: number): number => arm(t);",
      "}",
    ].join("\n"),
  );
  TestValidator.equals(
    "violations of the hand-written source",
    describePackageViolations(samplingViolations([fixture])),
    [
      "5 lazy `cache` is assigned in a closure",
      "11 calls `AutoMovieMotionHumanReach.solve` at sample time",
      "11 calls `arm` (`solveArm`) at sample time",
      "18 lazy `held` is assigned in a closure",
      "32 lazy `readCache` is assigned in a closure",
      "37 calls `arm` (`solveArm`) at sample time",
      "43 lazy `bound` is assigned in a closure",
      "48 lazy `retained` is assigned in a closure",
      "49 calls `arm` (`solveArm`) at sample time",
    ],
  );

  // 2. The packages.
  expectNoPackageViolations(
    "Sampling candidates for preparing calls or captured cache writes",
    samplingViolations(await readPackageSources()),
  );
}

function samplingViolations(
  files: IPackageSourceFile[],
): IPackageSourceViolation[] {
  const candidates: IPackageSourceViolation[] = [];
  for (const file of files) {
    const imports: Map<string, ISourceImportBinding> = sourceImports(
      file.source,
    );
    for (const call of file.calls) {
      const detail: string | undefined = preparingCall(call, imports);
      if (detail !== undefined && sampled(call))
        candidates.push({ file, node: call, detail });
    }
    for (const list of file.lets) {
      if (enclosingFunction(list) === undefined) continue;
      for (const declaration of list.declarations)
        if (ts.isIdentifier(declaration.name) && admitsUndefined(declaration))
          candidates.push({
            file,
            node: declaration,
            detail: `lazy \`${declaration.name.text}\` is assigned in a closure`,
          });
    }
  }
  const checker: ts.TypeChecker = localBindings(candidates);
  const escapes: Map<ts.FunctionLikeDeclaration, Set<ts.Node>> = new Map();
  return candidates.filter(({ node }: IPackageSourceViolation): boolean => {
    if (ts.isCallExpression(node))
      return sampled(node, checker) && readsImport(node.expression, checker);
    if (!ts.isVariableDeclaration(node) || !ts.isIdentifier(node.name))
      return false;
    const owner: ts.FunctionLikeDeclaration = enclosingFunction(node)!;
    let returned: Set<ts.Node> | undefined = escapes.get(owner);
    if (returned === undefined) {
      returned = returnedClosures(owner, checker);
      escapes.set(owner, returned);
    }
    return filled(owner, node.name, returned, checker);
  });
}

/* Bind the indexed syntax trees and the standard array API in memory. */
function localBindings(candidates: IPackageSourceViolation[]): ts.TypeChecker {
  const sources: Map<string, ts.SourceFile> = new Map();
  for (const candidate of candidates) {
    const source: ts.SourceFile = candidate.file.source;
    sources.set(source.fileName, source);
  }
  const options: ts.CompilerOptions = {
    noResolve: true,
    lib: ["lib.es2019.d.ts"],
    types: [],
  };
  const host: ts.CompilerHost = ts.createCompilerHost(options);
  const getSourceFile: ts.CompilerHost["getSourceFile"] = host.getSourceFile;
  host.getSourceFile = (fileName, ...args) =>
    sources.get(fileName) ?? getSourceFile(fileName, ...args);
  host.resolveModuleNameLiterals = (names) =>
    names.map(() => ({ resolvedModule: undefined }));
  return ts.createProgram([...sources.keys()], options, host).getTypeChecker();
}

/* The nearest function enclosing a node, if any. */
function enclosingFunction(
  node: ts.Node,
): ts.FunctionLikeDeclaration | undefined {
  for (let at: ts.Node = node.parent; at !== undefined; at = at.parent)
    if (isSourceFunction(at)) return at;
  return undefined;
}

/* Whether a node runs inside a sampled function: nested and taking the time. */
function sampled(node: ts.Node, checker?: ts.TypeChecker): boolean {
  for (
    let at: ts.FunctionLikeDeclaration | undefined = enclosingFunction(node);
    at !== undefined;
    at = enclosingFunction(at)
  )
    if (
      samplesTime(at) &&
      enclosingFunction(at) !== undefined &&
      (checker === undefined ||
        !ts.isCallExpression(at.parent) ||
        at.parent.arguments[0] !== at ||
        arrayIteration(at.parent, checker) === undefined)
    )
      return true;
  return false;
}

/* Resolve the import owner through its value use, including shadowed names. */
function readsImport(
  expression: ts.Expression,
  checker: ts.TypeChecker,
): boolean {
  const value: ts.Expression = stripSourceExpression(expression);
  if (ts.isPropertyAccessExpression(value))
    return readsImport(value.expression, checker);
  const binding: ts.Symbol | undefined = checker.getSymbolAtLocation(value);
  return binding === undefined || (binding.flags & ts.SymbolFlags.Alias) !== 0;
}

/* Whether a returned closure assigns that function's own variable. */
function filled(
  owner: ts.FunctionLikeDeclaration,
  name: ts.Identifier,
  returned: Set<ts.Node>,
  checker: ts.TypeChecker,
): boolean {
  if (returned.size === 0 || owner.body === undefined) return false;
  const binding: ts.Symbol | undefined = checker.getSymbolAtLocation(name);
  function visit(node: ts.Node, escaped: boolean): boolean {
    if (
      escaped &&
      ts.isBinaryExpression(node) &&
      ts.isIdentifier(node.left) &&
      node.left.text === name.text &&
      isAssignment(node.operatorToken.kind) &&
      checker.getSymbolAtLocation(node.left) === binding
    )
      return true;
    const inside: boolean = escaped || returned.has(node);
    return (
      ts.forEachChild(node, (child: ts.Node): boolean => visit(child, inside)) ??
      false
    );
  }
  return visit(owner.body, false);
}

/*
 * Closures retained by return values. Traverse value initializers by binding
 * and stop at each retained function. A mapped result can retain a callback's
 * return value without retaining the callback itself.
 */
function returnedClosures(
  owner: ts.FunctionLikeDeclaration,
  checker: ts.TypeChecker,
): Set<ts.Node> {
  const returned: Set<ts.Node> = new Set();
  const visited: Set<ts.Node> = new Set();
  const invoked: Set<ts.Node> = new Set();
  function read(node: ts.Node, call: boolean = false): void {
    const seen: Set<ts.Node> = call ? invoked : visited;
    if (seen.has(node)) return;
    seen.add(node);
    if (isSourceFunction(node)) {
      if (call) scanBody(node);
      else returned.add(node);
    } else if (ts.isIdentifier(node)) {
      const declaration: ts.Declaration | undefined =
        checker.getSymbolAtLocation(node)?.valueDeclaration;
      if (declaration !== undefined) read(declaration, call);
    } else if (ts.isVariableDeclaration(node) || ts.isPropertyAssignment(node)) {
      if (node.initializer !== undefined) read(node.initializer, call);
    } else if (ts.isShorthandPropertyAssignment(node)) {
      const declaration: ts.Declaration | undefined =
        checker.getShorthandAssignmentValueSymbol(node)?.valueDeclaration;
      if (declaration !== undefined) read(declaration, call);
    } else if (ts.isConditionalExpression(node)) {
      read(node.whenTrue, call);
      read(node.whenFalse, call);
    } else if (ts.isPropertyAccessExpression(node)) {
      const declaration: ts.Declaration | undefined =
        checker.getSymbolAtLocation(node.name)?.valueDeclaration;
      if (
        declaration !== undefined &&
        (isSourceFunction(declaration) ||
          ts.isPropertyAssignment(declaration) ||
          ts.isShorthandPropertyAssignment(declaration))
      )
        read(declaration, call);
      else read(node.expression);
    } else if (ts.isElementAccessExpression(node)) read(node.expression);
    else if (ts.isCallExpression(node)) readCall(node);
    else ts.forEachChild(node, (child: ts.Node): void => read(child, call));
  }
  function readCall(call: ts.CallExpression): void {
    const iteration = arrayIteration(call, checker);
    if (iteration === "forEach") return;
    if (
      iteration !== undefined &&
      ts.isPropertyAccessExpression(call.expression)
    ) {
      read(call.expression.expression);
      const callback: ts.Expression | undefined = call.arguments[0];
      if (callback !== undefined) read(callback, true);
      for (const argument of call.arguments.slice(1)) read(argument);
    } else {
      read(call.expression, true);
      for (const argument of call.arguments) read(argument);
    }
  }
  function scanBody(fn: ts.FunctionLikeDeclaration): void {
    if (fn.body === undefined) return;
    if (ts.isBlock(fn.body)) ts.forEachChild(fn.body, scan);
    else read(fn.body);
  }
  function scan(node: ts.Node): void {
    if (isSourceFunction(node)) return;
    if (ts.isReturnStatement(node) && node.expression !== undefined)
      read(node.expression);
    ts.forEachChild(node, scan);
  }
  scanBody(owner);
  return returned;
}

/* Inline callbacks to typed arrays run as part of the containing call. */
function arrayIteration(
  call: ts.CallExpression,
  checker: ts.TypeChecker,
): "map" | "flatMap" | "forEach" | undefined {
  const access: ts.Expression = call.expression;
  if (!ts.isPropertyAccessExpression(access)) return undefined;
  const name: string = access.name.text;
  if (name !== "map" && name !== "flatMap" && name !== "forEach")
    return undefined;
  const receiver: ts.Type = checker.getTypeAtLocation(access.expression);
  return checker.isArrayType(receiver) || checker.isTupleType(receiver)
    ? name
    : undefined;
}

function samplesTime(node: ts.SignatureDeclarationBase): boolean {
  const first: ts.ParameterDeclaration | undefined = node.parameters[0];
  return (
    first !== undefined &&
    ts.isIdentifier(first.name) &&
    TIMES.has(first.name.text) &&
    first.type?.kind === ts.SyntaxKind.NumberKeyword
  );
}

function preparingCall(
  call: ts.CallExpression,
  imports: Map<string, ISourceImportBinding>,
): string | undefined {
  const chain: string[] | undefined = sourceEntityChain(call.expression);
  if (chain === undefined) return undefined;
  const binding: ISourceImportBinding | undefined = imports.get(chain[0]!);
  if (binding === undefined) return undefined;
  const called: string = chain.length > 1 ? chain.at(-1)! : binding.imported;
  if (!PREPARING.test(called)) return undefined;
  const written: string = chain.join(".");
  return chain.length === 1 && called !== written
    ? `calls \`${written}\` (\`${called}\`) at sample time`
    : `calls \`${written}\` at sample time`;
}

function admitsUndefined(declaration: ts.VariableDeclaration): boolean {
  const type: ts.TypeNode | undefined = declaration.type;
  return (
    type !== undefined &&
    ts.isUnionTypeNode(type) &&
    type.types.some(
      (member: ts.TypeNode): boolean =>
        member.kind === ts.SyntaxKind.UndefinedKeyword,
    )
  );
}

function isAssignment(kind: ts.SyntaxKind): boolean {
  return (
    kind === ts.SyntaxKind.EqualsToken ||
    kind === ts.SyntaxKind.QuestionQuestionEqualsToken ||
    kind === ts.SyntaxKind.BarBarEqualsToken ||
    kind === ts.SyntaxKind.AmpersandAmpersandEqualsToken
  );
}
