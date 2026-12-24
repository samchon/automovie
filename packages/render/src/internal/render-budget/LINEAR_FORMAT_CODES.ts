/**
 * Block-compressed sRGB formats of WebGL2, each with the format of the same
 * blocks that three.js knows the size of.
 *
 * @reference Khronos Group, "WebGL Extension Registry", the constants of
 *   `WEBGL_compressed_texture_s3tc_srgb`, `EXT_texture_compression_bptc`,
 *   `WEBGL_compressed_texture_etc` and `WEBGL_compressed_texture_astc`
 */
export const LINEAR_FORMAT_CODES: ReadonlyMap<number, number> = new Map([
  ...[0, 1, 2, 3].map((block): [number, number] => [0x8c4c + block, 0x83f0 + block]),
  [0x8e8d, 0x8e8c],
  [0x9275, 0x9274],
  [0x9279, 0x9278],
  ...Array.from({ length: 14 }, (_, block): [number, number] => [0x93d0 + block, 0x93b0 + block]),
]);
