import { AutoMovieGeometryTextDigest } from "@automovie/geometry";
import * as THREE from "three";

/**
 * Give each address a flat colour of its own that does not depend on the other
 * addresses, their number or their order.
 *
 * The hue, saturation and lightness come from the digest of the address, within
 * a range that stands out from black. Two addresses that fall closer than
 * {@link APART} in every channel are told apart by the next digest of the later
 * one in the order of addresses, so only such a pair can change when another
 * object comes in.
 */
export function colorMaskAddresses(
  addresses: Iterable<string>,
): Map<string, THREE.Color> {
  const taken: number[][] = [];
  const colors: Map<string, THREE.Color> = new Map();
  for (
    const address of
    [...new Set(addresses)].sort((
    a: string,
    b: string,
  ): number => (a < b ? -1 : 1))
  )
    for (let attempt: number = 0;; ++attempt) {
      const digest: string = AutoMovieGeometryTextDigest.sha256(attempt === 0 ? address : `${address}\0${attempt}`).replace(
        "sha256:",
        "",
      );
      const color: THREE.Color = new THREE.Color().setHSL(
        parseInt(digest.slice(0, 4), 16) / 0x10000,
        0.6 + (0.4 * parseInt(digest.slice(4, 6), 16)) / 0xff,
        0.35 + (0.3 * parseInt(digest.slice(6, 8), 16)) / 0xff,
        THREE.SRGBColorSpace,
      );
      const hex: number = color.getHex();
      const channels: number[] = [hex >> 16, (hex >> 8) & 0xff, hex & 0xff];
      // A crowded palette asks for less and less, so the search ends.
      const apart: number = APART / (1 + Math.floor(attempt / 64));
      if (
        attempt < 1024 &&
        taken.some((other: number[]): boolean => other.every((
        value: number,
        i: number,
      ): boolean => Math.abs(value - channels[i]!) < apart))
      )
        continue;
      taken.push(channels);
      colors.set(address, color);
      break;
    }
  return colors;
}

/** Steps of 256 in at least one channel between two colours. */
const APART: number = 8;
