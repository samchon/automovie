import ts from "typescript-compiler";

/**
 * The names of an expression that is an identifier or a chain of property
 * accesses on one, such as `["A", "b", "c"]` for `A.b.c`, through parentheses,
 * non-null assertions and type assertions; `undefined` for any other
 * expression.
 *
 * @param expression The expression to read.
 */
export function sourceEntityChain(
  expression: ts.Expression,
): string[] | undefined {
  if (
    ts.isParenthesizedExpression(expression) ||
    ts.isNonNullExpression(expression) ||
    ts.isAsExpression(expression) ||
    ts.isSatisfiesExpression(expression) ||
    ts.isTypeAssertionExpression(expression)
  )
    return sourceEntityChain(expression.expression);
  if (ts.isIdentifier(expression)) return [expression.text];
  if (ts.isPropertyAccessExpression(expression) && ts.isIdentifier(expression.name)) {
    const owner: string[] | undefined = sourceEntityChain(expression.expression);
    return owner === undefined ? undefined : [...owner, expression.name.text];
  }
  return undefined;
}
