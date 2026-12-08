import type { IRotationKeyTrack } from "./i-human-key-track/IRotationKeyTrack";
import type { IScalarKeyTrack } from "./i-human-key-track/IScalarKeyTrack";
import type { IVectorKeyTrack } from "./i-human-key-track/IVectorKeyTrack";

/** Authored keys for a human track before its display curve is encoded. */
export type IHumanKeyTrack =
  | IScalarKeyTrack
  | IVectorKeyTrack
  | IRotationKeyTrack;
