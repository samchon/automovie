import type { AutoMovieHumanSide, AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * Close the fingers within the clinical ranges in the AAOS Joint Motion
 * (1965), and fold the thumb across the middle phalanges.
 */
export function readStrikingFingerCurl(
  side: AutoMovieHumanSide,
): Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>> {
  return side === "left"
    ? {
        leftIndexProximal: [85, 0, 0],
        leftIndexIntermediate: [100, 0, 0],
        leftIndexDistal: [70, 0, 0],
        leftMiddleProximal: [85, 0, 0],
        leftMiddleIntermediate: [100, 0, 0],
        leftMiddleDistal: [70, 0, 0],
        leftRingProximal: [85, 0, 0],
        leftRingIntermediate: [100, 0, 0],
        leftRingDistal: [70, 0, 0],
        leftLittleProximal: [85, 0, 0],
        leftLittleIntermediate: [100, 0, 0],
        leftLittleDistal: [70, 0, 0],
        leftThumbProximal: [40, 0, 0],
        leftThumbDistal: [40, 0, 0],
      }
    : {
        rightIndexProximal: [85, 0, 0],
        rightIndexIntermediate: [100, 0, 0],
        rightIndexDistal: [70, 0, 0],
        rightMiddleProximal: [85, 0, 0],
        rightMiddleIntermediate: [100, 0, 0],
        rightMiddleDistal: [70, 0, 0],
        rightRingProximal: [85, 0, 0],
        rightRingIntermediate: [100, 0, 0],
        rightRingDistal: [70, 0, 0],
        rightLittleProximal: [85, 0, 0],
        rightLittleIntermediate: [100, 0, 0],
        rightLittleDistal: [70, 0, 0],
        rightThumbProximal: [40, 0, 0],
        rightThumbDistal: [40, 0, 0],
      };
}
