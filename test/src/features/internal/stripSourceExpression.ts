import ts from "typescript-compiler";

/**
 * The expression under its parentheses, type assertions, `as`, `satisfies`
 * and non-null assertions.
 *
 * @param expression The expression to unwrap.
 */
export function stripSourceExpression(expression: ts.Expression): ts.Expression {
  while (
    ts.isParenthesizedExpression(expression) ||
    ts.isNonNullExpression(expression) ||
    ts.isAsExpression(expression) ||
    ts.isSatisfiesExpression(expression) ||
    ts.isTypeAssertionExpression(expression)
  )
    expression = expression.expression;
  return expression;
}
