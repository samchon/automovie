import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanKeyTrack } from "./IHumanKeyTrack";
import { encodeHumanPolynomial } from "./encodeHumanPolynomial";
import type { IKey } from "./prepare-human-curve/IKey";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanKeyReader } from "./prepareHumanKeyReader";
import { refuseHumanPolynomial } from "./refuseHumanPolynomial";

/** Admit authored keys once and refuse an unrepresentable local-second curve. */
export function prepareHumanCurveResult(
  channel: IHumanKeyTrack,
  context?: Pick<IAutoMovieMotionHumanActionContext, "subject" | "offset">,
  rootStops: boolean = false,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedCurve, IAutoMovieMotionError, null> {
  const read: ReturnType<typeof prepareHumanKeyReader> = prepareHumanKeyReader(
    channel,
    context,
  );
  if (!read.success) return read;
  const curve: IAutoMovieMotionHumanPreparedCurve | null =
    channel.type === "rotation"
      ? prepareHumanCurve(channel, false, read.value)
      : encodeHumanPolynomial(
          channel.keys.map(({ time }: IKey): number => time),
          channel.keys,
          channel.type === "scalar" ? 1 : 3,
          read.value.at,
          read.value.rate!,
          rootStops,
        );
  return curve === null
    ? {
        ...refuseHumanPolynomial(channel.keys.length, context),
        ...(read.warnings === undefined ? {} : { warnings: read.warnings }),
      }
    : { ...read, value: curve };
}
