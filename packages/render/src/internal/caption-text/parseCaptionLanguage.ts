import type { IAutoMovieCaptionLanguageIdentity } from "@automovie/interface";

import { GRANDFATHERED_LANGUAGE_TAGS } from "./GRANDFATHERED_LANGUAGE_TAGS";
import { isLanguageExtensionSingleton } from "./isLanguageExtensionSingleton";
import { isLanguageVariant } from "./isLanguageVariant";
import { LANGUAGE_ALPHA } from "./LANGUAGE_ALPHA";
import { LANGUAGE_ALPHANUMERIC } from "./LANGUAGE_ALPHANUMERIC";
import { LANGUAGE_DIGIT } from "./LANGUAGE_DIGIT";

/**
 * Parse RFC 5646 syntax without registry lookup.
 *
 * Return null for malformed tags.
 */
export function parseCaptionLanguage(
  value: string,
): IAutoMovieCaptionLanguageIdentity | null {
  if (/^[A-Za-z0-9-]+$/u.test(value) === false) return null;
  const comparisonKey: string = value.toLowerCase();
  if (GRANDFATHERED_LANGUAGE_TAGS.has(comparisonKey))
    return { display: value, comparisonKey };

  const subtags: string[] = value.split("-");
  if (
    subtags.some(
      (subtag: string): boolean =>
        subtag.length === 0 ||
        subtag.length > 8 ||
        LANGUAGE_ALPHANUMERIC.test(subtag) === false,
    )
  )
    return null;

  if (subtags[0]!.toLowerCase() === "x")
    return subtags.length > 1 ? { display: value, comparisonKey } : null;

  let index: number = 0;
  const language: string = subtags[index++]!;
  if (LANGUAGE_ALPHA.test(language) === false || language.length < 2)
    return null;
  if (language.length <= 3) {
    for (
      let extlangCount: number = 0;
      extlangCount < 3 &&
      index < subtags.length &&
      subtags[index]!.length === 3 &&
      LANGUAGE_ALPHA.test(subtags[index]!);
      extlangCount += 1
    )
      index += 1;
  }

  if (
    index < subtags.length &&
    subtags[index]!.length === 4 &&
    LANGUAGE_ALPHA.test(subtags[index]!)
  )
    index += 1;
  if (
    index < subtags.length &&
    ((subtags[index]!.length === 2 && LANGUAGE_ALPHA.test(subtags[index]!)) ||
      (subtags[index]!.length === 3 && LANGUAGE_DIGIT.test(subtags[index]!)))
  )
    index += 1;

  const variants: Set<string> = new Set();
  while (index < subtags.length && isLanguageVariant(subtags[index]!)) {
    const variant: string = subtags[index]!.toLowerCase();
    if (variants.has(variant)) return null;
    variants.add(variant);
    index += 1;
  }

  const singletons: Set<string> = new Set();
  while (
    index < subtags.length &&
    isLanguageExtensionSingleton(subtags[index]!)
  ) {
    const singleton: string = subtags[index]!.toLowerCase();
    if (singletons.has(singleton)) return null;
    singletons.add(singleton);
    index += 1;
    const firstExtensionSubtag: number = index;
    while (
      index < subtags.length &&
      subtags[index]!.length >= 2 &&
      subtags[index]!.length <= 8
    )
      index += 1;
    if (index === firstExtensionSubtag) return null;
  }

  if (index < subtags.length && subtags[index]!.toLowerCase() === "x") {
    index += 1;
    if (index === subtags.length) return null;
    index = subtags.length;
  }

  return index === subtags.length ? { display: value, comparisonKey } : null;
}
