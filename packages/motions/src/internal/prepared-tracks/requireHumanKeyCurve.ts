import type { IAutoMovieResult } from "@automovie/interface";
import {
  type AutoMovieEngineMotionKeyChannels as Channels,
  type IAutoMovieEngineKernelError,
} from "@automovie/engine";
import { createHumanMotionAbort, createHumanMotionAborts } from "../human-refusal-diagnostics/humanMotionAbort";


/** Carry an engine admission refusal through the human command's diagnostic boundary. */
export function requireHumanKeyCurve<T>(
  result: IAutoMovieResult<T, IAutoMovieEngineKernelError<Channels.RefusalKind | "channel">, null>,
): NonNullable<T> {
  if (result.success) {
    if (result.value === null || result.value === undefined)
      throw new Error("An admitted key curve must provide its reader.");
    return result.value;
  }
  throw createHumanMotionAborts(result.errors.map((error) => ({
    refusal: createHumanMotionAbort({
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
