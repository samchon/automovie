/**
 * A round name: letters, digits, dots, underscores and hyphens, starting with a
 * letter or digit, so it is one folder name.
 */
export const CAPTURE_PLAN_ROUND_PATTERN: RegExp = /^[a-z0-9][a-z0-9._-]*$/iu;
