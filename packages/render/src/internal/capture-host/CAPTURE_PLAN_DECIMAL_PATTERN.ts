/**
 * A decimal number's grammar: digits with an optional point and exponent.
 */
export const CAPTURE_PLAN_DECIMAL_PATTERN: RegExp =
  /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/u;
