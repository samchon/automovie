import { AutoMovieGeometryText } from "@automovie/geometry";
/**
 * True when reversing `word` produces a lexicographically smaller sequence of
 * vertex keys under code-unit order.
 */
export function isReversedRecoveryWord(word: readonly string[]): boolean {
  for (let i: number = 0, j: number = word.length - 1; i < j; ++i, --j) {
    const order: number = AutoMovieGeometryText.compareCodeUnits(
      word[j]!,
      word[i]!,
    );
    if (order !== 0) return order < 0;
  }
  return false;
}
