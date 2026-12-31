/** Only the OpenCV.js operations used by the mask inspection. */
export type OpenCV = Pick<
  typeof import("@techstark/opencv-js"),
  | "Mat"
  | "MatVector"
  | "connectedComponentsWithStats"
  | "findContours"
  | "distanceTransform"
  | "CV_8UC1"
  | "CV_32S"
  | "CV_32F"
  | "CC_STAT_LEFT"
  | "CC_STAT_TOP"
  | "CC_STAT_WIDTH"
  | "CC_STAT_HEIGHT"
  | "CC_STAT_AREA"
  | "RETR_CCOMP"
  | "CHAIN_APPROX_NONE"
  | "DIST_L2"
  | "DIST_MASK_PRECISE"
>;

/** Original pixels of a recorded pass, in row-major order from the top left. */
export interface ICaptureRaster {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
  readonly pass: string;
}
