import type { IAutoMovieFont, IAutoMovieFontGlyph } from "@automovie/interface";

/**
 * Leave the letters out of a text that none of the fonts has, since the text
 * engine of a browser would take them from another font without telling.
 *
 * A letter with its marks, or the parts of a Korean syllable, is there when one
 * font has it composed or has all of its parts, as a text engine tries both.
 * Failing that, each part stays that some font has.
 *
 * @returns The text that is left, and each letter that was left out, once.
 */
export function keepCoveredLetters(
  text: string,
  fonts: readonly Pick<IAutoMovieFont, "glyphs">[],
): { text: string; missing: string[] } {
  const sets: ReadonlySet<number>[] = fonts.map(
    ({ glyphs }: Pick<IAutoMovieFont, "glyphs">): ReadonlySet<number> =>
      new Set(glyphs.map(({ codePoint }: IAutoMovieFontGlyph): number => codePoint)),
  );
  function covered(letters: string): boolean {
    return sets.some((set: ReadonlySet<number>): boolean =>
      [...letters].every(
        (letter: string): boolean =>
          UNDRAWN.test(letter) || set.has(letter.codePointAt(0)!),
      ),
    );
  }
  const missing: Set<string> = new Set();
  const kept: string = text.replace(
    /[\u1100-\u11FF]+|\P{M}\p{M}*|\p{M}+/gu,
    (cluster: string): string => {
      if (
        covered(cluster.normalize("NFC")) || covered(cluster.normalize("NFD"))
      )
        return cluster;
      return [...cluster]
        .filter((letter: string): boolean => {
          if (covered(letter)) return true;
          missing.add(letter);
          return false;
        })
        .join("");
    },
  );
  return { text: kept, missing: [...missing] };
}

/** What draws nothing, so that no font needs a glyph for it. */
const UNDRAWN: RegExp = /[\s\p{Cc}\p{Default_Ignorable_Code_Point}]/u;
