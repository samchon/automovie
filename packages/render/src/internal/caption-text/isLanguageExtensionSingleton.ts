/**
 * Whether a subtag is an extension singleton: one letter or digit other than
 * `x`.
 */
export function isLanguageExtensionSingleton(value: string): boolean {
  return value.length === 1 && /^[0-9A-WY-Za-wy-z]$/u.test(value);
}
