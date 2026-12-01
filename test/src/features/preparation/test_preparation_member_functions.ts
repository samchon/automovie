import { TestValidator } from "@nestia/e2e";
import ts from "typescript-compiler";

import type { IPackageSourceFile } from "../internal/IPackageSourceFile";
import type { IPackageSourceViolation } from "../internal/IPackageSourceViolation";
import { describePackageViolations } from "../internal/describePackageViolations";
import { expectNoPackageViolations } from "../internal/expectNoPackageViolations";
import { parsePackageSource } from "../internal/parsePackageSource";
import { readPackageSources } from "../internal/readPackageSources";
import { sourceMemberStatements } from "../internal/sourceMemberStatements";
import { stripSourceExpression } from "../internal/stripSourceExpression";

/**
 * A module or namespace function is declared with `function`: no `const` at a
 * source's top level or a namespace's holds an arrow or a function expression,
 * through parentheses, `as`, `satisfies`, type and non-null assertions. Every
 * package's sources are read, public and internal, with no baseline or
 * exception.
 *
 * Scenarios:
 *
 * 1. A hand-written source reports exactly its top-level arrow, its function
 *    expression under a cast and its arrow inside a namespace, and neither a
 *    `function` declaration, an arrow inside a function nor a const holding
 *    data, so the check cannot pass by reading nothing.
 * 2. No package source declares a member function as a const.
 */
export async function test_preparation_member_functions(): Promise<void> {
  // 1. The hand-written source.
  const fixture: IPackageSourceFile = parsePackageSource(
    "engine",
    "motion/internal/fixture.ts",
    [
      "export const lerp = (a: number, b: number): number => a + b;",
      "export const scale = (function (a: number): number { return a; }) as (a: number) => number;",
      "export namespace Curve { export const sample = (t: number): number => t; }",
      "export function plan(t: number): number { const f = (x: number): number => x; return f(t); }",
      "export const LIMIT: number = 1;",
    ].join("\n"),
  );
  TestValidator.equals(
    "violations of the hand-written source",
    describePackageViolations(functionViolations([fixture])),
    [
      "1 `lerp` holds a function",
      "2 `scale` holds a function",
      "3 `sample` holds a function",
    ],
  );

  // 2. The packages.
  expectNoPackageViolations(
    "A module or namespace const holds a function",
    functionViolations(await readPackageSources()),
  );
}

function functionViolations(
  files: IPackageSourceFile[],
): IPackageSourceViolation[] {
  const violations: IPackageSourceViolation[] = [];
  for (const file of files)
    for (const statement of sourceMemberStatements(file.source)) {
      if (
        !ts.isVariableStatement(statement) ||
        (statement.declarationList.flags & ts.NodeFlags.Const) === 0
      )
        continue;
      for (const declaration of statement.declarationList.declarations) {
        if (declaration.initializer === undefined) continue;
        const value: ts.Expression = stripSourceExpression(
          declaration.initializer,
        );
        if (ts.isArrowFunction(value) || ts.isFunctionExpression(value))
          violations.push({
            file,
            node: declaration,
            detail: `\`${declaration.name.getText(file.source)}\` holds a function`,
          });
      }
    }
  return violations;
}
