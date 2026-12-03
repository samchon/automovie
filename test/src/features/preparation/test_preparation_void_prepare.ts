import { TestValidator } from "@nestia/e2e";
import ts from "typescript-compiler";

import type { IPackageSourceFile } from "../internal/IPackageSourceFile";
import type { IPackageSourceViolation } from "../internal/IPackageSourceViolation";
import { describePackageViolations } from "../internal/describePackageViolations";
import { expectNoPackageViolations } from "../internal/expectNoPackageViolations";
import { isSourceFunction } from "../internal/isSourceFunction";
import { parsePackageSource } from "../internal/parsePackageSource";
import { readPackageSources } from "../internal/readPackageSources";

/* `prepare` or a name opening with it, such as `prepareRig`; not `prepared`. */
const PREPARE: RegExp = /^prepare(?![a-z0-9])/;

/**
 * A preparation returns what it prepared: no function, method, method
 * signature or function-typed property named `prepare`, or with a name opening
 * with `prepare`, returns `void` or `Promise<void>`, so none stores its result
 * as state. A return type left out counts as `void` when the body returns no
 * value. Every package's sources are read, public and internal, with no
 * baseline or exception.
 *
 * Scenarios:
 *
 * 1. A hand-written source reports exactly its interface method and
 *    function-typed property, its object's arrow, its class method and its
 *    function returning `Promise<void>`, and neither a `prepare` returning a
 *    closure nor a `prepared` member, so the check cannot pass by reading
 *    nothing.
 * 2. No package source declares a `prepare` returning `void`.
 */
export async function test_preparation_void_prepare(): Promise<void> {
  // 1. The hand-written source.
  const fixture: IPackageSourceFile = parsePackageSource(
    "motions",
    "law/internal/fixture.ts",
    [
      "export interface IValue { read(): number; prepare(): void; prepareAll?: () => void; }",
      "export function prepare(input: number): (t: number) => number { return (t: number): number => t * input; }",
      "const out: IValue = { prepare: (): void => void cache.build(), prepared: (): void => {} };",
      "class Holder { public prepare() { this.ready = true; } }",
      "export function prepareRig(): Promise<void> { return Promise.resolve(); }",
    ].join("\n"),
  );
  TestValidator.equals(
    "violations of the hand-written source",
    describePackageViolations(voidViolations([fixture])),
    [
      "1 `prepare` returns void",
      "1 `prepareAll` returns void",
      "3 `prepare` returns void",
      "4 `prepare` returns void",
      "5 `prepareRig` returns void",
    ],
  );

  // 2. The packages.
  expectNoPackageViolations(
    "A `prepare` returns void and stores its result",
    voidViolations(await readPackageSources()),
  );
}

function voidViolations(files: IPackageSourceFile[]): IPackageSourceViolation[] {
  const violations: IPackageSourceViolation[] = [];
  for (const file of files) {
    function report(node: ts.Node, name: ts.PropertyName | undefined): void {
      violations.push({
        file,
        node,
        detail: `\`${name!.getText(file.source)}\` returns void`,
      });
    }
    for (const node of file.named) {
      const name: ts.Identifier | ts.StringLiteral = (
        node as ts.NamedDeclaration
      ).name as ts.Identifier | ts.StringLiteral;
      if (PREPARE.test(name.text)) {
        if (
          (ts.isFunctionDeclaration(node) ||
            ts.isMethodDeclaration(node) ||
            ts.isMethodSignature(node)) &&
          returnsVoid(node)
        )
          report(node, name);
        else if (
          (ts.isPropertySignature(node) || ts.isPropertyDeclaration(node)) &&
          node.type !== undefined &&
          ts.isFunctionTypeNode(node.type) &&
          isVoid(node.type.type)
        )
          report(node, name);
        else if (
          (ts.isPropertyAssignment(node) ||
            ts.isPropertyDeclaration(node) ||
            ts.isVariableDeclaration(node)) &&
          node.initializer !== undefined &&
          (ts.isArrowFunction(node.initializer) ||
            ts.isFunctionExpression(node.initializer)) &&
          returnsVoid(node.initializer)
        )
          report(node, name);
      }
    }
  }
  return violations;
}

function isVoid(type: ts.TypeNode): boolean {
  if (type.kind === ts.SyntaxKind.VoidKeyword) return true;
  return (
    ts.isTypeReferenceNode(type) &&
    ts.isIdentifier(type.typeName) &&
    type.typeName.text === "Promise" &&
    type.typeArguments?.length === 1 &&
    type.typeArguments[0]!.kind === ts.SyntaxKind.VoidKeyword
  );
}

function returnsVoid(node: ts.SignatureDeclaration): boolean {
  if (node.type !== undefined) return isVoid(node.type);
  const body: ts.Node | undefined = (node as ts.FunctionLikeDeclaration).body;
  if (body === undefined || !ts.isBlock(body)) return false;
  let value: boolean = false;
  function scan(child: ts.Node): void {
    if (value || isSourceFunction(child)) return;
    if (ts.isReturnStatement(child) && child.expression !== undefined)
      value = true;
    else ts.forEachChild(child, scan);
  }
  ts.forEachChild(body, scan);
  return !value;
}
