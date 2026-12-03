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
 * No module or namespace member is a second name for another declaration: no
 * `const` at a source's top level or a namespace's has an initializer that is
 * an identifier or a property access, through parentheses, `as`, `satisfies`,
 * type and non-null assertions. Every package's sources are read, public and
 * internal, with no baseline or exception.
 *
 * Scenarios:
 *
 * 1. A hand-written source reports exactly its top-level alias, its alias
 *    through casts and parentheses and its alias inside a namespace, and
 *    neither a call's result, a function's local alias nor a `let`, so the
 *    check cannot pass by reading nothing.
 * 2. No package source declares a member alias.
 */
export async function test_preparation_member_aliases(): Promise<void> {
  // 1. The hand-written source.
  const fixture: IPackageSourceFile = parsePackageSource(
    "motions",
    "next/AutoMovieMotionHumanStrike.ts",
    [
      'import { punch } from "./punch";',
      "export const strike: Law = punch;",
      "export const jab: Law = ((Laws.punch as unknown) as Law);",
      "export namespace Laws { export const kick: Law = (kickLaw)!; }",
      "export const ready: number = punch.plan();",
      "function local(): void { const held: Law = punch; }",
      "export let mutable: Law = punch;",
    ].join("\n"),
  );
  TestValidator.equals(
    "violations of the hand-written source",
    describePackageViolations(aliasViolations([fixture])),
    [
      "2 `strike` aliases `punch`",
      "3 `jab` aliases `Laws.punch`",
      "4 `kick` aliases `kickLaw`",
    ],
  );

  // 2. The packages.
  expectNoPackageViolations(
    "A module or namespace const aliases another declaration",
    aliasViolations(await readPackageSources()),
  );
}

function aliasViolations(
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
        if (ts.isIdentifier(value) || ts.isPropertyAccessExpression(value))
          violations.push({
            file,
            node: declaration,
            detail: ts.isIdentifier(declaration.name)
              ? `\`${declaration.name.text}\` aliases \`${value.getText(file.source)}\``
              : `a destructuring aliases \`${value.getText(file.source)}\``,
          });
      }
    }
  return violations;
}
