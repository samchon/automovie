import { TestValidator } from "@nestia/e2e";
import ts from "typescript-compiler";

import type { IPackageSourceFile } from "../internal/IPackageSourceFile";
import type { IPackageSourceViolation } from "../internal/IPackageSourceViolation";
import { describePackageViolations } from "../internal/describePackageViolations";
import { expectNoPackageViolations } from "../internal/expectNoPackageViolations";
import { parsePackageSource } from "../internal/parsePackageSource";
import { readPackageSources } from "../internal/readPackageSources";

/**
 * A namespace imports nothing: no `import` or `export import` declaration
 * appears inside any namespace, nested ones and ambient ones included. Every
 * package's sources are read, public and internal, with no baseline or
 * exception.
 *
 * Scenarios:
 *
 * 1. A hand-written source reports exactly its `import` and `export import`
 *    inside a namespace and the `import` inside a nested namespace, and not
 *    the source's own top-level import, so the check cannot pass by reading
 *    nothing.
 * 2. No package source imports inside a namespace.
 */
export async function test_preparation_namespace_imports(): Promise<void> {
  // 1. The hand-written source.
  const fixture: IPackageSourceFile = parsePackageSource(
    "motions",
    "next/AutoMovieMotionHumanStrike.ts",
    [
      'import { Laws } from "./Laws";',
      "export namespace AutoMovieMotionHumanStrike {",
      "  import punch = Laws.punch;",
      "  export import kick = Laws.kick;",
      "  export namespace Presets {",
      "    import JAB = Laws.JAB;",
      "  }",
      "}",
    ].join("\n"),
  );
  TestValidator.equals(
    "violations of the hand-written source",
    describePackageViolations(importViolations([fixture])),
    [
      "3 imports `punch` inside a namespace",
      "4 imports `kick` inside a namespace",
      "6 imports `JAB` inside a namespace",
    ],
  );

  // 2. The packages.
  expectNoPackageViolations(
    "A namespace imports a declaration",
    importViolations(await readPackageSources()),
  );
}

function importViolations(
  files: IPackageSourceFile[],
): IPackageSourceViolation[] {
  const violations: IPackageSourceViolation[] = [];
  for (const file of files) {
    // An import can stand only among a module's or a namespace's statements.
    function read(statements: ts.NodeArray<ts.Statement>, inside: boolean): void {
      for (const node of statements) {
        if (inside && ts.isImportEqualsDeclaration(node))
          violations.push({
            file,
            node,
            detail: `imports \`${node.name.text}\` inside a namespace`,
          });
        else if (inside && ts.isImportDeclaration(node))
          violations.push({
            file,
            node,
            detail: `imports \`${node.moduleSpecifier.getText(file.source)}\` inside a namespace`,
          });
        if (!ts.isModuleDeclaration(node)) continue;
        let body: ts.ModuleBody | undefined = node.body;
        while (body !== undefined && ts.isModuleDeclaration(body))
          body = body.body;
        if (body !== undefined && ts.isModuleBlock(body))
          read(body.statements, true);
      }
    }
    read(file.source.statements, false);
  }
  return violations;
}
