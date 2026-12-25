import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFont } from "@automovie/interface";

import { keepCoveredLetters } from "./keepCoveredLetters";

function having(letters: string): Pick<IAutoMovieFont, "glyphs"> {
  return {
    glyphs: [...letters].map((letter: string) => ({
      codePoint: letter.codePointAt(0)!,
      advance: 1,
      contours: [],
    })),
  };
}

describe("keepCoveredLetters", (): void => {
  test("keeps what a font or a fallback has, and what draws nothing", (): void => {
    // Arabic seen and lam, a line break, a zero-width joiner, and Hebrew alef.
    const text: string = "\u0633\u0644\n\u200D \u05D0";
    assert.deepEqual(
      keepCoveredLetters(text, [having("\u0633\u0644"), having("\u05D0")]),
      { text, missing: [] },
    );
  });

  test("leaves out each letter that no font has, and names it once", (): void => {
    assert.deepEqual(
      keepCoveredLetters("\u0633x\u0644xy", [having("\u0633\u0644")]),
      { text: "\u0633\u0644", missing: ["x", "y"] },
    );
  });

  test("takes a marked letter composed or in its parts, as one font has it", (): void => {
    const parts: string = "e\u0301";
    for (const [text, font] of [
      [parts, "\u00E9"],
      ["\u00E9", parts],
      ["\u1112\u1161\u11AB", "\uD55C"],
    ] as const)
      assert.deepEqual(keepCoveredLetters(text, [having(font)]), { text, missing: [] });
    // The mark alone is missing, so the letter stays without it.
    assert.deepEqual(keepCoveredLetters("x\u0301", [having("x")]), { text: "x", missing: ["\u0301"] });
  });
});
