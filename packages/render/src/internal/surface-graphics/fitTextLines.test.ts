import assert from "node:assert/strict";
import { test } from "vitest";

import { fitTextLines } from "./fitTextLines";

test("a text is made as much smaller as its box needs, and no more than a twentieth beyond", (): void => {
  let laid: number = 0;
  /** Words of one width in lines of height 1. */
  function lay(count: number, word: number): (width: number) => { widest: number; height: number } {
    return (width) => {
      ++laid;
      const each: number = Math.max(1, Math.floor(width / word));
      return { widest: Math.min(count, each) * word, height: Math.ceil(count / each) };
    };
  }
  assert.equal(fitTextLines(lay(6, 1), 3, 2).shrink, 1);
  assert.equal(laid, 1);
  // A word twice as wide as its box.
  assert.equal(fitTextLines(lay(1, 6), 3, 9).shrink, 2);
  laid = 0;
  // 100 words of width 1 in a box of 10 by 2: five lines of 20 to 24 words need a height of 5,
  // and so does the width of 25 for four lines, so 2.5 is the first growth that holds them.
  const { shrink, lines } = fitTextLines(lay(100, 1), 10, 2);
  assert.ok(shrink >= 2.5 && shrink <= 2.5 * 1.05, `${shrink}`);
  assert.ok(lines.height <= 2 * shrink && lines.widest <= 10 * shrink);
  // Steps of a twentieth from the box itself would lay it twenty times.
  assert.ok(laid <= 8, `${laid}`);
});
