import type { SkinPoseAttribute } from "./SkinPoseAttribute";

/** An attribute and the version a cached pose was computed from. */
export interface ISkinPosePosition {
  /** The attribute read. */
  attribute: SkinPoseAttribute;

  /** Its version when read. */
  version: number;
}
