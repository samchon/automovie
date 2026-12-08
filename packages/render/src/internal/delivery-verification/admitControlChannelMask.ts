import type { IAutoMovieSemanticMask } from "@automovie/interface";

import type { IControlChannelWriter } from "./IControlChannelWriter";

/**
 * Keep the first mask frame's palette and refuse a later frame painted with
 * another, since one channel cannot carry two conventions.
 */
export function admitControlChannelMask(
  writer: Pick<IControlChannelWriter, "mask">,
  index: number,
  mask: IAutoMovieSemanticMask | null,
): void {
  if (writer.mask === undefined) {
    writer.mask = mask;
    return;
  }
  if ((writer.mask?.digest ?? null) !== (mask?.digest ?? null))
    throw new Error(
      `Control frame ${index} painted its mask with another palette than frame 0`,
    );
}
