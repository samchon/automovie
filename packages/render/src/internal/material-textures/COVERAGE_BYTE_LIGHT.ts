import * as THREE from "three";

/** The light that each byte of a colour stands for, in a picture of sRGB and in one of light. */
export const COVERAGE_BYTE_LIGHT: Readonly<
  Record<"srgb" | "linear", ArrayLike<number>>
> = {
  srgb: decode(THREE.SRGBColorSpace),
  linear: decode(THREE.LinearSRGBColorSpace),
};

function decode(space: THREE.ColorSpace): ArrayLike<number> {
  const color: THREE.Color = new THREE.Color();
  return Float64Array.from(
    { length: 256 },
    (_: unknown, byte: number): number =>
      color.setRGB(byte / 255, byte / 255, byte / 255, space).r,
  );
}
