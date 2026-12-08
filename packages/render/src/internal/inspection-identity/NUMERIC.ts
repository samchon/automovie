/**
 * Decimal literals and unsigned binary, octal, and hexadecimal integers.
 */
export const NUMERIC: RegExp =
  /^\s*(?:[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|0x[0-9a-f]+|0o[0-7]+|0b[01]+)\s*$/iu;
