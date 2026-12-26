import * as THREE from "three";

/**
 * The deterministic flat color of mask index `i`: golden-angle hue stepping,
 * full saturation, mid lightness. Adjacent nodes land far apart on the hue
 * wheel, and the same scene always gets the same colors.
 *
 * @reference [Weisstein, Golden Angle](https://mathworld.wolfram.com/GoldenAngle.html).
 *   One turn times the smaller golden fraction, rounded to 0.001 degree.
 *   The remainder maps a nonnegative node index to a hue in turns.
 *   HSL saturation 1 and lightness 1/2 put each swatch on the outer colour
 *   wheel in Three's working space. One index costs constant work at any
 *   raster size. Rounding and display quantization allow colours to recur,
 *   so node identity comes from the binding rather than the RGB value.
 */
export function colorForSemanticMaskIndex(index: number): THREE.Color {
  return new THREE.Color().setHSL(((index * 137.508) % 360) / 360, 1, 0.5);
}
