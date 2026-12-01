import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";
import type { IHumanTypingFinger } from "./IHumanTypingFinger";

/*
 * The finger that strikes a key.
 * Parameter key: One lower-case character printed on a US QWERTY key, or
 *   " " for the space bar.
 * Returns: The key's finger; undefined for a key the map has not.
 */
export function humanTypingFinger(key: string): IHumanTypingFinger | undefined {
  return KEYS.get(key);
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

const KEYS: ReadonlyMap<string, IHumanTypingFinger> = new Map(
  COLUMNS.flatMap(
    ([side, digit, home, keys]): (readonly [string, IHumanTypingFinger])[] =>
      [...keys].map(
        (key: string): readonly [string, IHumanTypingFinger] => [
          key,
          { side, digit, home },
        ],
      ),
  ),
);
