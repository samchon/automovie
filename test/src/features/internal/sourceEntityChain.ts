import ts from "typescript-compiler";

import { stripSourceExpression } from "./stripSourceExpression";

/**
 * The names of an expression that is an identifier or a chain of property
 * accesses on one, such as `["A", "b", "c"]` for `A.b.c`, through the wrappers
 * `stripSourceExpression` removes; `undefined` for any other expression.
 *
 * @param expression The expression to read.
 */
export function sourceEntityChain(
  expression: ts.Expression,
): string[] | undefined {
  const value: ts.Expression = stripSourceExpression(expression);
  if (ts.isIdentifier(value)) return [value.text];
  if (ts.isPropertyAccessExpression(value) && ts.isIdentifier(value.name)) {
    const owner: string[] | undefined = sourceEntityChain(value.expression);
    return owner === undefined ? undefined : [...owner, value.name.text];
  }
  return undefined;
}
