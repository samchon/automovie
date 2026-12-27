import type { IAutoMovieInspectionTrailChannel } from "@automovie/interface";

import type { ITrailChannelRead } from "./ITrailChannelRead";

/**
 * Write one channel per quantity from the readings of a trail's samples. A
 * quantity its owner had nowhere on the trail is left out.
 *
 * @param rows The readings of each sample, every row with the same channels.
 */
export function collectTrailChannels(
  rows: readonly (readonly ITrailChannelRead[])[],
): IAutoMovieInspectionTrailChannel[] {
  return (rows[0] ?? []).flatMap(
    (
      { channel }: ITrailChannelRead,
      column: number,
    ): IAutoMovieInspectionTrailChannel[] => {
      const values: ITrailChannelRead["value"][] = rows.map(
        (row: readonly ITrailChannelRead[]) => row[column]!.value,
      );
      if (
        values.every((value: ITrailChannelRead["value"]): boolean => value === null)
      )
        return [];
      // The reader gave each value in the form its channel's type names.
      return [
        {
          type: channel.type,
          id: channel.id,
          label: channel.label,
          unit: channel.unit,
          ...(channel.resolution === undefined
            ? {}
            : { resolution: channel.resolution }),
          ...(channel.type === "vector" ? { space: channel.space } : {}),
          values,
        } as IAutoMovieInspectionTrailChannel,
      ];
    },
  );
}
