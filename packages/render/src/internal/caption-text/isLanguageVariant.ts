import { LANGUAGE_DIGIT } from "./LANGUAGE_DIGIT";

/**
 * Whether a subtag has a variant's shape: five to eight characters, or four
 * starting with a digit.
 */
export function isLanguageVariant(value: string): boolean {
  return (
    (value.length >= 5 && value.length <= 8) ||
    (value.length === 4 && LANGUAGE_DIGIT.test(value[0]!))
  );
}
