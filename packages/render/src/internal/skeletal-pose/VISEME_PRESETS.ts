import type {
  AutoMovieExpressionPreset,
  IAutoMovieHumanVisemeWeights,
} from "@automovie/interface";

/**
 * The mouth preset of each viseme, or null for a closed mouth; the rows are
 * explained on `visemeChannelWeights`.
 */
export const VISEME_PRESETS: readonly (readonly [
  keyof IAutoMovieHumanVisemeWeights,
  AutoMovieExpressionPreset | null,
])[] = [
  ["sil", null],
  ["PP", null],
  ["FF", null],
  ["TH", "ih"],
  ["DD", "ih"],
  ["kk", "ih"],
  ["CH", "ou"],
  ["SS", "ee"],
  ["nn", "ih"],
  ["RR", "ou"],
  ["aa", "aa"],
  ["E", "ee"],
  ["I", "ih"],
  ["O", "oh"],
  ["U", "ou"],
];
