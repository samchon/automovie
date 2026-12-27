import type { IFaceCoefficients } from "../../src/internal/photo-runtime/face-fit/IFaceCoefficients";
import type { IFaceScore } from "./IFaceScore";

/** A trained face document before the stage and sources of its publication. */
export interface IFaceTrained {
  version: number;
  inputs: readonly string[];
  axes: readonly string[];
  model: IFaceCoefficients;
  report: {
    training: number;
    calibration: IFaceScore;
    heldOut: IFaceScore;
    stress: IFaceScore;
  };
}
