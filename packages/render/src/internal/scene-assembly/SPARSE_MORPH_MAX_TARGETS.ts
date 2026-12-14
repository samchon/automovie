/**
 * Maximum morph targets supported on one sparse morph region geometry.
 *
 * Packed four per `vec4` into 64 vertex uniform slots, well below WebGL2's
 * 256-vector floor, and strictly below 2048 so target indices are exact in
 * both Float32 position entries and Float16 normal entries.
 */
export const SPARSE_MORPH_MAX_TARGETS: number = 256;
