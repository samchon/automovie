import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/*
 * The touch-typing finger map of a US QWERTY keyboard: each key's hand,
 * finger and that finger's home-row key.
 *
 * Touch typing rests the fingers on the home row (`a s d f` and `j k l ;`)
 * and gives each finger the keyboard columns above and below its home key,
 * the index fingers also the inner column beside theirs and the little
 * fingers every key outward of theirs (Feit, Weir and Oulasvirta 2016, "How
 * We Type: Movement Strategies and Performance in Everyday Typing", CHI
 * 2016, the touch-typing reference their participants are compared with).
 * The number row is staggered half a key left of the letters, so each digit
 * key belongs to the column of the letter below and to its right: `6` above
 * `y`, the right index's. The space bar is struck by the right thumb, whose
 * home is the space bar itself; typists vary in the thumb they use, and one
 * fixed thumb keeps the map deterministic.
 */
export namespace HumanTyping {
  /* One key's finger: the hand, the digit's tip and the finger's home key. */
  export interface IFinger {
    /* The hand. */
    side: AutoMovieHumanSide;
    /* The striking digit's tip. */
    digit: IAutoMovieMotionHumanHand.DigitSurface;
    /* The key the finger rests on between strokes. */
    home: string;
  }

  /*
   * The finger that strikes a key.
   * Parameter key: One lower-case character printed on a US QWERTY key, or
   *   " " for the space bar.
   * Returns: The key's finger; undefined for a key the map has not.
   */
  export function finger(key: string): IFinger | undefined {
    return KEYS.get(key);
  }
}

/* Each finger's columns, top row first, and its home key. */
const COLUMNS: readonly (readonly [
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand.DigitSurface,
  string,
  string,
])[] = [
  ["left", "littleTip", "a", "`1qaz"],
  ["left", "ringTip", "s", "2wsx"],
  ["left", "middleTip", "d", "3edc"],
  ["left", "indexTip", "f", "4rfv5tgb"],
  ["right", "indexTip", "j", "6yhn7ujm"],
  ["right", "middleTip", "k", "8ik,"],
  ["right", "ringTip", "l", "9ol."],
  ["right", "littleTip", ";", "0p;/-['=]\\"],
  ["right", "thumbTip", " ", " "],
];

const KEYS: ReadonlyMap<string, HumanTyping.IFinger> = new Map(
  COLUMNS.flatMap(
    ([side, digit, home, keys]): (readonly [string, HumanTyping.IFinger])[] =>
      [...keys].map(
        (key: string): readonly [string, HumanTyping.IFinger] => [
          key,
          { side, digit, home },
        ],
      ),
  ),
);
