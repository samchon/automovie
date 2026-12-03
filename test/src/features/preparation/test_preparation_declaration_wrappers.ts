import { TestValidator } from "@nestia/e2e";
import ts from "typescript-compiler";

import type { IPackageSourceFile } from "../internal/IPackageSourceFile";
import type { IPackageSourceViolation } from "../internal/IPackageSourceViolation";
import { describePackageViolations } from "../internal/describePackageViolations";
import { expectNoPackageViolations } from "../internal/expectNoPackageViolations";
import { parsePackageSource } from "../internal/parsePackageSource";
import { readPackageSources } from "../internal/readPackageSources";
import { sourceEntityChain } from "../internal/sourceEntityChain";
import { sourceMemberStatements } from "../internal/sourceMemberStatements";
import { stripSourceExpression } from "../internal/stripSourceExpression";

/* A comment that only names the declaration's site. */
const SITE: RegExp = /^The record of `?[\w$.]+`?(?:'s site)?\.$/;

/**
 * Each declaration is declared once, under one name, and each type is named
 * for what it holds: at a source's or a namespace's top level, no function
 * only forwards its parameters to another function, no type alias only names
 * another type with its own type parameters, no empty interface only extends
 * another, no export renames a declaration, and no declaration's comment is
 * "The record of X's site" or "The record of X.". A `const` holding another
 * declaration is the member-alias case's. Every package's sources are read,
 * public and internal, with no baseline or exception.
 *
 * Scenarios:
 *
 * 1. A hand-written source reports exactly its forwarding function and
 *    method, its type alias, its empty interface, its renamed export and its
 *    two types documented by their site, and neither a function that adds an
 *    argument, a type alias that fills a type argument, an interface with a
 *    member, a re-export under its own name nor a record documented by its
 *    content, so the check cannot pass by reading nothing.
 * 2. No package source wraps a declaration or names a type for its site.
 */
export async function test_preparation_declaration_wrappers(): Promise<void> {
  // 1. The hand-written source.
  const fixture: IPackageSourceFile = parsePackageSource(
    "motions",
    "affordance/internal/fixture.ts",
    [
      'import { punch } from "./punch";',
      "export function strike(target: number, ...rest: number[]): number { return punch.plan(target, ...rest); }",
      "export namespace Laws { export function kick(a: number): number { return kickLaw(a); } }",
      "export type IStrike<T> = IPunch<T>;",
      "export interface IKick extends IFoot {}",
      'export { punch as jab } from "./punch";',
      "/* The record of `IOperateHandFrame`'s site. */",
      "type IOperateHandFrame = { point: number };",
      "/** The record of operateLongInsertStaff. */",
      "export namespace operateLongInsertStaff { export interface IRun { width: number } }",
      "export function lead(target: number): number { return punch.plan(target, 1); }",
      "export type IBoth = IPunch<number>;",
      "export interface IKnee extends IFoot { lift: number }",
      'export { punch } from "./punch";',
      "/** The record of a capture still writing its files. */",
      "export interface IRunning { files: string[] }",
    ].join("\n"),
  );
  TestValidator.equals(
    "violations of the hand-written source",
    describePackageViolations(wrapperViolations([fixture])),
    [
      "2 `strike` only forwards to `punch.plan`",
      "3 `kick` only forwards to `kickLaw`",
      "4 `IStrike` only names `IPunch`",
      "5 `IKick` only extends `IFoot`",
      "6 export renames `punch` to `jab`",
      "8 `IOperateHandFrame` is named for its site",
      "10 `operateLongInsertStaff` is named for its site",
    ],
  );

  // 2. The packages.
  expectNoPackageViolations(
    "A declaration is wrapped by a second one or a type named for its site",
    wrapperViolations(await readPackageSources()),
  );
}

function wrapperViolations(
  files: IPackageSourceFile[],
): IPackageSourceViolation[] {
  const violations: IPackageSourceViolation[] = [];
  for (const file of files) {
    const text: string = file.source.text;
    for (const statement of sourceMemberStatements(file.source)) {
      const name: string | undefined = (
        statement as { name?: ts.Node }
      ).name?.getText(file.source);
      if (ts.isFunctionDeclaration(statement)) {
        const target: string | undefined = forwarded(statement);
        if (target !== undefined)
          violations.push({
            file,
            node: statement,
            detail: `\`${name}\` only forwards to \`${target}\``,
          });
      } else if (ts.isTypeAliasDeclaration(statement)) {
        if (
          ts.isTypeReferenceNode(statement.type) &&
          sameArguments(statement.typeParameters, statement.type.typeArguments)
        )
          violations.push({
            file,
            node: statement,
            detail: `\`${name}\` only names \`${statement.type.typeName.getText(file.source)}\``,
          });
      } else if (ts.isInterfaceDeclaration(statement)) {
        const heritage: readonly ts.HeritageClause[] =
          statement.heritageClauses ?? [];
        const base: ts.ExpressionWithTypeArguments | undefined =
          heritage.length === 1 && heritage[0]!.types.length === 1
            ? heritage[0]!.types[0]
            : undefined;
        if (
          statement.members.length === 0 &&
          base !== undefined &&
          sameArguments(statement.typeParameters, base.typeArguments)
        )
          violations.push({
            file,
            node: statement,
            detail: `\`${name}\` only extends \`${base.expression.getText(file.source)}\``,
          });
      } else if (
        ts.isExportDeclaration(statement) &&
        statement.exportClause !== undefined &&
        ts.isNamedExports(statement.exportClause)
      )
        for (const element of statement.exportClause.elements)
          if (
            element.propertyName !== undefined &&
            element.propertyName.getText(file.source) !== element.name.text
          )
            violations.push({
              file,
              node: element,
              detail: `export renames \`${element.propertyName.getText(file.source)}\` to \`${element.name.text}\``,
            });
      if (
        name !== undefined &&
        (ts.isInterfaceDeclaration(statement) ||
          ts.isTypeAliasDeclaration(statement) ||
          ts.isModuleDeclaration(statement) ||
          ts.isClassDeclaration(statement) ||
          ts.isEnumDeclaration(statement))
      ) {
        const comment: ts.CommentRange | undefined = ts
          .getLeadingCommentRanges(text, statement.pos)
          ?.at(-1);
        if (
          comment !== undefined &&
          SITE.test(commentText(text.slice(comment.pos, comment.end)))
        )
          violations.push({
            file,
            node: statement,
            detail: `\`${name}\` is named for its site`,
          });
      }
    }
  }
  return violations;
}

/*
 * The callee a function only forwards its parameters to, in order, as a
 * returned or evaluated call; `undefined` when it does anything else.
 */
function forwarded(node: ts.FunctionDeclaration): string | undefined {
  const statements: readonly ts.Statement[] | undefined = node.body?.statements;
  if (statements === undefined || statements.length !== 1) return undefined;
  const only: ts.Statement = statements[0]!;
  let value: ts.Expression | undefined = ts.isReturnStatement(only)
    ? only.expression
    : ts.isExpressionStatement(only)
      ? only.expression
      : undefined;
  if (value === undefined) return undefined;
  value = stripSourceExpression(value);
  if (ts.isAwaitExpression(value)) value = stripSourceExpression(value.expression);
  if (!ts.isCallExpression(value) && !ts.isNewExpression(value)) return undefined;
  const chain: string[] | undefined = sourceEntityChain(value.expression);
  const args: readonly ts.Expression[] = value.arguments ?? [];
  if (chain === undefined || args.length !== node.parameters.length)
    return undefined;
  for (let i: number = 0; i < args.length; ++i) {
    const parameter: ts.ParameterDeclaration = node.parameters[i]!;
    if (!ts.isIdentifier(parameter.name)) return undefined;
    const arg: ts.Expression = args[i]!;
    const passed: ts.Expression =
      parameter.dotDotDotToken !== undefined && ts.isSpreadElement(arg)
        ? arg.expression
        : arg;
    if (!ts.isIdentifier(passed) || passed.text !== parameter.name.text)
      return undefined;
  }
  return chain.join(".");
}

/* Whether a type's arguments are exactly the declaration's type parameters. */
function sameArguments(
  parameters: readonly ts.TypeParameterDeclaration[] | undefined,
  args: readonly ts.TypeNode[] | undefined,
): boolean {
  const names: string[] = (parameters ?? []).map(
    (parameter: ts.TypeParameterDeclaration): string => parameter.name.text,
  );
  const given: readonly ts.TypeNode[] = args ?? [];
  return (
    names.length === given.length &&
    given.every(
      (arg: ts.TypeNode, i: number): boolean =>
        ts.isTypeReferenceNode(arg) &&
        ts.isIdentifier(arg.typeName) &&
        arg.typeArguments === undefined &&
        arg.typeName.text === names[i],
    )
  );
}

/* A comment's words, without its markers and line stars. */
function commentText(comment: string): string {
  return comment
    .replace(/^\/\*+|\*+\/$|^\/\//g, "")
    .split("\n")
    .map((line: string): string => line.replace(/^\s*\*?\s?/, "").trim())
    .join(" ")
    .trim();
}
