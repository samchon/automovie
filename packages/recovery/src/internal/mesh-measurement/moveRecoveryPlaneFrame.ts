import type { IAutoMoviePlaneFrame } from "@automovie/interface";

/** The plane parallel to a frame at one coordinate along its normal. */
export function moveRecoveryPlaneFrame(
  frame: IAutoMoviePlaneFrame,
  coordinate: number,
): IAutoMoviePlaneFrame {
  return {
    ...frame,
    origin: [
      frame.n[0] * coordinate,
      frame.n[1] * coordinate,
      frame.n[2] * coordinate,
    ],
  };
}
