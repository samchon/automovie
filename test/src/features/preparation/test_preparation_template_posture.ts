import { TestValidator } from "@nestia/e2e";
import ts from "typescript-compiler";

import type { IPackageSourceFile } from "../internal/IPackageSourceFile";
import type { IPackageSourceViolation } from "../internal/IPackageSourceViolation";
import { describePackageViolations } from "../internal/describePackageViolations";
import { expectNoPackageViolations } from "../internal/expectNoPackageViolations";
import { parsePackageSource } from "../internal/parsePackageSource";
import { readPackageSources } from "../internal/readPackageSources";
import { stripSourceExpression } from "../internal/stripSourceExpression";

/*
 * The folders of `motions/src` that hold no template: the primitive layer
 * `packages/motions/AGENTS.md` names with the grammar's operators, and the
 * capture harness. Every other folder holds templates.
 */
const LAYERS: ReadonlySet<string> = new Set([
  "audit",
  "authoring",
  "body",
  "capture",
  "chain",
  "compose",
  "entity",
  "executable",
  "grammar",
  "law",
  "legged",
  "perform",
  "posture",
]);

/**
 * No action template declares a posture closure: in a template folder of
 * `motions`, no method, function, variable or property named `posture` is a
 * function, whether written in place or named from a function the source
 * declares. A template returns prepared data that the evaluator samples.
 * Every template source is read, public and internal, with no baseline or
 * exception.
 *
 * Scenarios:
 *
 * 1. A hand-written template reports exactly its property arrow, its method,
 *    its shorthand and named properties holding the source's functions and its
 *    `posture` variable, and neither a `posture` holding data nor a call of
 *    another plan's posture, so the check cannot pass by reading nothing.
 * 2. A posture closure in a primitive folder is not a template's.
 * 3. No template source declares a posture closure.
 */
export async function test_preparation_template_posture(): Promise<void> {
  // 1. The hand-written template.
  const lines: string[] = [
    "export function plan(base: IPlan): IPlan[] {",
    "  function hold(t: number): IPosture { return base.posture(t); }",
    "  const posture = (t: number): IPosture => hold(t);",
    "  return [",
    "    { posture: (t: number): IPosture => base.posture(t) },",
    "    { posture(t: number): IPosture { return base.posture(t); } },",
    "    { posture: hold },",
    "    { posture },",
    "    { posture: base.posture(0) },",
    "  ];",
    "}",
  ];
  const template: IPackageSourceFile = parsePackageSource(
    "motions",
    "striking/internal/fixture.ts",
    lines.join("\n"),
  );
  TestValidator.equals(
    "violations of the hand-written template",
    describePackageViolations(postureViolations([template])),
    [
      "3 `posture` is a closure",
      "5 `posture` is a closure",
      "6 `posture` is a closure",
      "7 `posture` is a closure",
      "8 `posture` is a closure",
    ],
  );

  // 2. The same source as a primitive.
  TestValidator.equals(
    "violations of a primitive",
    postureViolations([
      parsePackageSource("motions", "compose/internal/fixture.ts", lines.join("\n")),
    ]).length,
    0,
  );

  // 3. The templates.
  expectNoPackageViolations(
    "An action template declares a posture closure",
    postureViolations(await readPackageSources()),
  );
}

function postureViolations(
  files: IPackageSourceFile[],
): IPackageSourceViolation[] {
  const violations: IPackageSourceViolation[] = [];
  for (const file of files) {
    const slash: number = file.path.indexOf("/");
    if (
      file.package !== "motions" ||
      slash === -1 ||
      LAYERS.has(file.path.slice(0, slash))
    )
      continue;
    // The functions the source declares, by name.
    const functions: Set<string> = new Set();
    for (const node of file.functions) {
      if (ts.isFunctionDeclaration(node)) {
        if (node.name !== undefined) functions.add(node.name.text);
        continue;
      }
      let holder: ts.Node = node.parent;
      while (
        ts.isParenthesizedExpression(holder) ||
        ts.isAsExpression(holder) ||
        ts.isSatisfiesExpression(holder) ||
        ts.isNonNullExpression(holder) ||
        ts.isTypeAssertionExpression(holder)
      )
        holder = holder.parent;
      if (ts.isVariableDeclaration(holder) && ts.isIdentifier(holder.name))
        functions.add(holder.name.text);
    }
    function holdsFunction(value: ts.Expression | undefined): boolean {
      if (value === undefined) return false;
      const stripped: ts.Expression = stripSourceExpression(value);
      return (
        isFunction(stripped) ||
        (ts.isIdentifier(stripped) && functions.has(stripped.text))
      );
    }
    for (const node of file.named) {
      const name: ts.Node = (node as ts.NamedDeclaration).name!;
      if (
        ts.isIdentifier(name) &&
        name.text === "posture" &&
        (ts.isMethodDeclaration(node) ||
          ts.isFunctionDeclaration(node) ||
          (ts.isShorthandPropertyAssignment(node) && functions.has("posture")) ||
          ((ts.isPropertyAssignment(node) ||
            ts.isPropertyDeclaration(node) ||
            ts.isVariableDeclaration(node)) &&
            holdsFunction(node.initializer)))
      )
        violations.push({ file, node, detail: "`posture` is a closure" });
    }
  }
  return violations;
}

function isFunction(node: ts.Expression): boolean {
  const stripped: ts.Expression = stripSourceExpression(node);
  return ts.isArrowFunction(stripped) || ts.isFunctionExpression(stripped);
}
