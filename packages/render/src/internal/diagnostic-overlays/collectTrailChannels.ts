import type { IAutoMovieInspectionTrailChannel } from "@automovie/interface";

import type { ITrailChannelRead } from "./ITrailChannelRead";

/**
 * Write one channel per quantity from the readings of a trail's samples. A
 * quantity its owner had nowhere on the trail is left out. One with a number
 * that is not finite stays, so the trail says where.
 *
 * @param rows The readings of each sample, every row with the same channels.
 * @param times The film second of each row.
 */
export function collectTrailChannels(
  rows: readonly (readonly ITrailChannelRead[])[],
  times: readonly number[],
): IAutoMovieInspectionTrailChannel[] {
  return (rows[0] ?? []).flatMap(
    (
      { channel }: ITrailChannelRead,
      column: number,
    ): IAutoMovieInspectionTrailChannel[] => {
      const reads: ITrailChannelRead[] = rows.map(
        (row: readonly ITrailChannelRead[]): ITrailChannelRead => row[column]!,
      );
      const values: ITrailChannelRead["value"][] = reads.map(
        ({ value }: ITrailChannelRead) => value,
      );
      const invalid: number[] = times.filter(
        (_: number, row: number): boolean => reads[row]!.invalid,
      );
      if (
        invalid.length === 0 &&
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
          ...(invalid.length === 0 ? {} : { invalid }),
        } as IAutoMovieInspectionTrailChannel,
      ];
    },
  );
}
