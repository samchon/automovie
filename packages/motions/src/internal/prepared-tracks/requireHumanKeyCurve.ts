import {
  type AutoMovieEngineMotionKeyChannels as Channels,
  type IAutoMovieEngineKernelError,
} from "@automovie/engine";

import { HumanMotionRefusals } from "../human-refusal-diagnostics/HumanMotionRefusals";
import {
  AutoMovieMotionHumanRefusal,
} from "../../law/AutoMovieMotionHumanRefusal";

/** Carry an engine admission refusal through the human command's diagnostic boundary. */
export function requireHumanKeyCurve<T>(
  result: IAutoMovieEngineKernelError.IResult<T, Channels.RefusalKind | "channel">,
): NonNullable<T> {
  if (result.success) {
    if (result.value === null || result.value === undefined)
      throw new Error("An admitted key curve must provide its reader.");
    return result.value;
  }
  throw new HumanMotionRefusals(result.errors.map((error) => ({
    refusal: new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: error.axis,
      value: error.value,
      feasible: error.feasible,
      reason: {
        velocity: "the declared tangent turns the curve back between keys",
        times: "key seconds must be strictly increasing",
        domain: "the numeric domain cannot represent this key curve",
        count: "the entries must align with the key seconds",
        channel: "the read must select an available channel",
      }[error.cause],
      fix: error.fix,
    }),
    time: error.location?.filmTime,
    point: error.location?.point,
  })));
}
