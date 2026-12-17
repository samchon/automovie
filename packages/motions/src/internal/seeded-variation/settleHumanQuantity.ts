import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanQuantity,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import { defaultsValue } from "../defaults/defaultsValue";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanQuantitySettled } from "./IHumanQuantitySettled";
import { chooseHumanVariation } from "./chooseHumanVariation";
import { drawHumanVariationBetween } from "./drawHumanVariationBetween";
import { varyHumanAnticipation } from "./varyHumanAnticipation";
import { varyHumanFault } from "./varyHumanFault";
import { varyHumanOffset } from "./varyHumanOffset";
import { varyHumanQuantity } from "./varyHumanQuantity";
import { varyHumanReaction } from "./varyHumanReaction";

/**
 * Settle a declared quantity for this performer and occurrence, with what it
 * reads to report. `repeat` numbers a range that states no repeat of its own.
 */
export function settleHumanQuantity(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  quantity: IAutoMovieMotionHumanQuantity,
  repeat: number = 0,
): IAutoMovieResult<IHumanQuantitySettled, IAutoMovieMotionError, null> {
  switch (quantity.type) {
    case "default": {
      const { value, use }: IAutoMovieMotionHumanDefault.IValued = defaultsValue(
        context,
        quantity,
      );
      if (typeof value !== "number")
        return refuseHumanMotion({
          kind: "parameter",
          performer: context.subject,
          axis: `${axis}.key`,
          value: quantity.key,
          reason: `the default "${quantity.key}" is not a number`,
          fix: "name a default that holds one number",
        }, context.offset);
      return shared(value, quantity.share, [
        { key: use.key, value, source: use.source },
      ]);
    }
    case "range": {
      const read: IAutoMovieMotionHumanVariation.IQuantified = varyHumanQuantity(
        context,
        { ...quantity, repeat: quantity.repeat ?? repeat },
      );
      return shared(read.value, quantity.share, [read.use]);
    }
    case "between":
      return quantified(drawHumanVariationBetween(context, quantity));
    case "choice":
      return quantified(chooseHumanVariation(context, quantity));
    case "latency": {
      const read: IAutoMovieMotionHumanVariation.IReacted = varyHumanReaction(
        context,
        quantity,
      );
      return { success: true, value: { value: read.delay, uses: read.uses } };
    }
    case "anticipation": {
      const read: IAutoMovieMotionHumanVariation.IAnticipated =
        varyHumanAnticipation(context, quantity);
      return {
        success: true,
        value: { value: read[quantity.of], uses: read.uses },
      };
    }
    case "fault":
      return varyHumanFault(context, axis, quantity);
    case "scattered": {
      const deviation: IAutoMovieResult<IHumanQuantitySettled, IAutoMovieMotionError, null> =
        typeof quantity.deviation === "number"
          ? { success: true, value: { value: quantity.deviation, uses: [] } }
          : settleHumanQuantity(context, `${axis}.deviation`, quantity.deviation, repeat);
      if (!deviation.success) return deviation;
      const missed: ReturnType<typeof varyHumanOffset> = varyHumanOffset(context, {
        key: quantity.key,
        deviation: deviation.value.value,
        bound: quantity.bound,
        dimensions: 1,
      });
      return missed.success
        ? {
            ...missed,
            value: {
              value: quantity.value + missed.value.offset[0]!,
              uses: [...deviation.value.uses, missed.value.use],
            },
          }
        : missed;
    }
  }

  function shared(
    whole: number,
    share: number | undefined,
    uses: readonly IAutoMovieMotionHumanVariation.IUse[],
  ): IAutoMovieResult<IHumanQuantitySettled, IAutoMovieMotionError, null> {
    return share === undefined || share > 0
      ? { success: true, value: { value: whole * (share ?? 1), uses } }
      : refuseHumanMotion({
          kind: "parameter",
          performer: context.subject,
          axis: `${axis}.share`,
          value: share,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: null,
            unit: "share",
            open: "minimum",
          },
          reason: "a quantity is taken in no part",
          fix: "take a positive share, or omit it for the whole",
        }, context.offset);
  }
}

function quantified(
  read: IAutoMovieResult<IAutoMovieMotionHumanVariation.IQuantified, IAutoMovieMotionError, null>,
): IAutoMovieResult<IHumanQuantitySettled, IAutoMovieMotionError, null> {
  return read.success
    ? { ...read, value: { value: read.value.value, uses: [read.value.use] } }
    : read;
}
