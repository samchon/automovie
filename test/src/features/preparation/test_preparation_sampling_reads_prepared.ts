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

/*
 * A function whose name opens with one of these words prepares: it solves,
 * fits, searches or plans. `solved` or `planar` does not match.
 */
const PREPARING: RegExp = /^(?:solve|fit|search|plan|prepare)(?![a-z0-9])/;

/* The names a sampled function gives its time parameter. */
const TIMES: ReadonlySet<string> = new Set(["t", "time", "seconds", "at", "now"]);

/**
 * A prepared motion's sampling only reads what was prepared: no function
 * nested in another and taking the sample time first calls a solve, fit,
 * search, plan or prepare function, and no closure fills a lazy `let x: T |
 * undefined` of its enclosing function on a first read. Every package's
 * sources are read, public and internal, with no baseline or exception.
 *
 * A sampled function is a nested function whose first parameter is named `t`,
 * `time`, `seconds`, `at` or `now` and typed `number`. A call counts when its
 * callee is an imported binding or a property chain on one, and the called
 * name (the chain's last name, or the imported name of a bare binding) opens
 * with `solve`, `fit`, `search`, `plan` or `prepare`; calls in functions nested
 * inside a sampled function count too. A lazy `let` is one declared in a
 * function, typed as a union with `undefined`, and assigned inside a closure
 * that function returns: one in a returned expression, or one declared under a
 * name a returned expression reads.
 *
 * Scenarios:
 *
 * 1. A hand-written source reports exactly its two preparing calls at sample
 *    time and its two lazy caches, one filled by a returned arrow and one by a
 *    returned function, and neither the solve its preparation runs, a `solved`
 *    read, a top-level function of time, a `let` its own function assigns nor
 *    one an event handler assigns, so the check cannot pass by reading
 *    nothing.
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
    ],
  );

  // 2. The packages.
  expectNoPackageViolations(
    "A sampled function calls a preparing function or fills a lazy cache",
    samplingViolations(await readPackageSources()),
  );
}

function samplingViolations(
  files: IPackageSourceFile[],
): IPackageSourceViolation[] {
  const violations: IPackageSourceViolation[] = [];
  for (const file of files) {
    const imports: Map<string, ISourceImportBinding> = sourceImports(
      file.source,
    );
    for (const call of file.calls) {
      const detail: string | undefined = preparingCall(call, imports);
      if (detail !== undefined && sampled(call))
        violations.push({ file, node: call, detail });
    }
    for (const list of file.lets) {
      const owner: ts.Node | undefined = enclosingFunction(list);
      if (owner === undefined) continue;
      for (const declaration of list.declarations)
        if (
          ts.isIdentifier(declaration.name) &&
          admitsUndefined(declaration) &&
          filled(owner, declaration.name.text)
        )
          violations.push({
            file,
            node: declaration,
            detail: `lazy \`${declaration.name.text}\` is assigned in a closure`,
          });
    }
  }
  return violations;
}

/* The nearest function enclosing a node, if any. */
function enclosingFunction(node: ts.Node): ts.Node | undefined {
  for (let at: ts.Node = node.parent; at !== undefined; at = at.parent)
    if (isSourceFunction(at)) return at;
  return undefined;
}

/* Whether a node runs inside a sampled function: nested and taking the time. */
function sampled(node: ts.Node): boolean {
  for (
    let at: ts.Node | undefined = enclosingFunction(node);
    at !== undefined;
    at = enclosingFunction(at)
  )
    if (
      samplesTime(at as ts.SignatureDeclarationBase) &&
      enclosingFunction(at) !== undefined
    )
      return true;
  return false;
}

/*
 * Whether a closure that a function returns assigns that function's variable
 * of this name.
 */
function filled(owner: ts.Node, name: string): boolean {
  let found: boolean = false;
  function visit(node: ts.Node, closure: ts.Node | undefined): void {
    if (found) return;
    if (
      closure !== undefined &&
      ts.isBinaryExpression(node) &&
      ts.isIdentifier(node.left) &&
      node.left.text === name &&
      isAssignment(node.operatorToken.kind) &&
      returns(owner, closure)
    ) {
      found = true;
      return;
    }
    const inner: ts.Node | undefined =
      closure ?? (isSourceFunction(node) ? node : undefined);
    ts.forEachChild(node, (child: ts.Node): void => visit(child, inner));
  }
  const body: ts.Node | undefined = (owner as ts.FunctionLikeDeclaration).body;
  if (body !== undefined) visit(body, undefined);
  return found;
}

/*
 * Whether a function returns a closure declared directly in it: the closure
 * lies in a returned expression (an arrow's expression body included), or is
 * declared under a name a returned expression reads, as a function or as
 * (part of) a variable's initializer. A closure that only handles an event or
 * runs before the function returns fills no lazy cache of a prepared motion.
 */
function returns(owner: ts.Node, closure: ts.Node): boolean {
  const returned: Set<string> = new Set();
  let enclosing: ts.Node = closure;
  while (enclosing.parent !== owner) {
    enclosing = enclosing.parent;
    if (ts.isReturnStatement(enclosing)) return true;
  }
  if (ts.isArrowFunction(owner) && owner.body === enclosing) return true;
  function read(node: ts.Node): void {
    if (ts.isIdentifier(node)) returned.add(node.text);
    ts.forEachChild(node, read);
  }
  function scan(node: ts.Node): void {
    if (isSourceFunction(node)) return;
    if (ts.isReturnStatement(node) && node.expression !== undefined)
      read(node.expression);
    ts.forEachChild(node, scan);
  }
  const body: ts.Node | undefined = (owner as ts.FunctionLikeDeclaration).body;
  if (body !== undefined) ts.forEachChild(body, scan);
  if (
    ts.isFunctionDeclaration(closure) &&
    closure.name !== undefined &&
    returned.has(closure.name.text)
  )
    return true;
  for (let node: ts.Node = closure; node !== owner; node = node.parent)
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      returned.has(node.name.text)
    )
      return true;
  return false;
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
