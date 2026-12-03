import { TestValidator } from "@nestia/e2e";
import ts from "typescript-compiler";

import type { IPackageSourceFile } from "../internal/IPackageSourceFile";
import type { IPackageSourceViolation } from "../internal/IPackageSourceViolation";
import { describePackageViolations } from "../internal/describePackageViolations";
import { expectNoPackageViolations } from "../internal/expectNoPackageViolations";
import { parsePackageSource } from "../internal/parsePackageSource";
import { readPackageSources } from "../internal/readPackageSources";
import { sourceMemberStatements } from "../internal/sourceMemberStatements";

/**
 * No member takes its type from another declaration: no `const`, `let` or
 * `var` at a source's top level or a namespace's, no interface or type-literal
 * property and no class property is typed `typeof X`, alone or as a member of
 * a union. Every package's sources are read, public and internal, with no
 * baseline or exception. A `typeof` under another type operator, such as
 * `keyof typeof X` or `ReturnType<typeof f>`, is not a member typed by it.
 *
 * Scenarios:
 *
 * 1. A hand-written source reports exactly its const typed `typeof`, its
 *    interface property, its class property and its const typed by a union
 *    with `typeof`, and neither a function's local nor a `keyof typeof`, so
 *    the check cannot pass by reading nothing.
 * 2. No package source types a member `typeof` another declaration.
 */
export async function test_preparation_member_typeof(): Promise<void> {
  // 1. The hand-written source.
  const fixture: IPackageSourceFile = parsePackageSource(
    "motions",
    "next/internal/AutoMovieMotionHumanStrikeLaws.ts",
    [
      'import { kick as kickLaw } from "./kick";',
      "export const kick: typeof kickLaw = kickLaw;",
      "export interface ILaws { punch: typeof punchLaw; reach: number; }",
      "export class Laws { public knee: typeof kneeLaw = kneeLaw; }",
      "export const maybe: typeof kickLaw | undefined = undefined;",
      "function local(): void { const held: typeof kickLaw = kickLaw; }",
      "export const KEYS: (keyof typeof kickLaw)[] = [];",
    ].join("\n"),
  );
  TestValidator.equals(
    "violations of the hand-written source",
    describePackageViolations(typeofViolations([fixture])),
    [
      "2 `kick` is typed `typeof kickLaw`",
      "3 `punch` is typed `typeof punchLaw`",
      "4 `knee` is typed `typeof kneeLaw`",
      "5 `maybe` is typed `typeof kickLaw`",
    ],
  );

  // 2. The packages.
  expectNoPackageViolations(
    "A member is typed `typeof` another declaration",
    typeofViolations(await readPackageSources()),
  );
}

function typeofViolations(
  files: IPackageSourceFile[],
): IPackageSourceViolation[] {
  const violations: IPackageSourceViolation[] = [];
  for (const file of files) {
    function check(
      member: ts.Node,
      name: ts.Node,
      type: ts.TypeNode | undefined,
    ): void {
      if (type === undefined) return;
      const members: readonly ts.TypeNode[] = ts.isUnionTypeNode(type)
        ? type.types
        : [type];
      for (const query of members)
        if (ts.isTypeQueryNode(query))
          violations.push({
            file,
            node: member,
            detail: `\`${name.getText(file.source)}\` is typed \`${query.getText(file.source)}\``,
          });
    }
    for (const statement of sourceMemberStatements(file.source))
      if (ts.isVariableStatement(statement))
        for (const declaration of statement.declarationList.declarations)
          check(declaration, declaration.name, declaration.type);
    for (const node of file.properties) check(node, node.name, node.type);
  }
  return violations;
}
