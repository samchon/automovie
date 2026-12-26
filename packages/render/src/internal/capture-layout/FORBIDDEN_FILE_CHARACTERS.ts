/**
 * A run of characters that some file system forbids or drops, that cannot be
 * seen, or that a tool reading the path would take for its own notation: `%`
 * starts the frame number of a printf-style image sequence. The zero-width
 * joiner, which holds an emoji together, stays.
 *
 * @reference [filenamify](https://github.com/sindresorhus/filenamify): control
 *   and reserved filename characters
 */
export const FORBIDDEN_FILE_CHARACTERS: RegExp =
  /(?:(?!\u200D)[<>:"/\\|?*%\p{Control}\p{Format}\p{Surrogate}\p{Zl}\p{Zp}\uFFF0-\uFFFF])+/gu;
