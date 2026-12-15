import type {
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanResolve,
  IAutoMovieMotionHumanResolveBendPreset,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { readBendPreset } from "./readBendPreset";

/**
 * An elbow preset on a body, in shares and in metres.
 * @param body The body.
 * @param preset A named preset or the shares themselves.
 * @param out Extra outward share of the upper arm; 0 by default.
 * @returns Both readings.
 */
export function humanResolveBend(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  preset: IAutoMovieMotionHumanResolve.BendPresetInput,
  out: number = 0,
): IAutoMovieMotionHumanResolve.IBend {
  const choice: IAutoMovieMotionHumanResolveBendPreset =
    readBendPreset(preset);
  const base: IAutoMovieMotionHumanBend.IShares =
    choice.type === "preset"
      ? AutoMovieMotionHumanBend.ARM[choice.name]
      : choice.shares;
  const shares: IAutoMovieMotionHumanBend.IShares = {
    ...base,
    out: base.out + out,
  };
  const length: number = body.measure.upperArm;
  return {
    shares,
    metres: {
      x: shares.out * length,
      y: shares.up * length,
      z: shares.forward * length,
    },
  };
}
