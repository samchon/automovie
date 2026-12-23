/**
 * A run of characters that some file system forbids or drops, that cannot be
 * seen, or that a tool reading the path would take for its own notation: `%`
 * starts the frame number of an ffmpeg image sequence. The zero-width joiner,
 * which holds an emoji together, stays.
 *
 * @reference Sindre Sorhus, filenamify 7.0.0 (MIT), `reControlChars` and
 *   filename-reserved-regex:
 *   https://github.com/sindresorhus/filenamify/blob/v7.0.0/filenamify.js
 * @reference FFmpeg Formats Documentation, "image2":
 *   https://ffmpeg.org/ffmpeg-formats.html#image2-1
 */
export const FORBIDDEN_FILE_CHARACTERS: RegExp =
  /(?:(?!\u200D)[<>:"/\\|?*%\p{Control}\p{Format}\p{Surrogate}\p{Zl}\p{Zp}\uFFF0-\uFFFF])+/gu;
