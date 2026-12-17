import type { IPhotoFacePoint } from "../../photo/runtime/structures/IPhotoFacePoint";

/** A synthetic portrait's pose, placement and site edits. */
export interface IPhotoFaceFixture {
  /** Degrees, with IPhotoFacePose's conventions. */
  yaw?: number;
  pitch?: number;
  roll?: number;

  /** Photo pixels per canonical centimetre; 30 by default. */
  pixelsPerCentimetre?: number;

  /** Photo position of the canonical origin; (500, 500) by default. */
  origin?: IPhotoFacePoint;

  /** Centimetres by which the lower inner lip margin drops below the upper. */
  lipGap?: number;

  /** Canonical sites to replace, or null for a missing landmark. */
  sites?: Record<number, readonly [number, number, number] | null>;
}
