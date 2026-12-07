import type { IAutoMovieMotionHumanPrimitive } from "@automovie/interface";

import { HUMAN_CHANNEL_MASK_ALL } from "../action-channels/HUMAN_CHANNEL_MASK_ALL";
import { humanChannelMask } from "../action-channels/humanChannelMask";
import type { IComposedHumanReads } from "./IComposedHumanReads";

/**
 * The channel mask a primitive reads at a second of its window: every channel
 * when it states none, its fixed channels, or the option its selector picks.
 *
 * @param source The primitive's reads.
 * @returns The reader and every mask it can return.
 */
export function prepareHumanPrimitiveReads(
  source: IAutoMovieMotionHumanPrimitive["reads"],
): IComposedHumanReads {
  if (source === undefined)
    return {
      read: (): number => HUMAN_CHANNEL_MASK_ALL,
      options: [HUMAN_CHANNEL_MASK_ALL],
    };
  if ("type" in source) {
    const options: readonly number[] = source.options.map(humanChannelMask);
    return {
      read: (t: number): number => options[source.select(t)]!,
      options,
    };
  }
  const fixed: number = humanChannelMask(source);
  return { read: (): number => fixed, options: [fixed] };
}
