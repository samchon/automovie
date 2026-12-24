import type {
  IAutoMovieInspectionTrailChannel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { formatQuantity } from "./formatQuantity";

/**
 * Print a channel's value at one sample with its unit. Only how the value is
 * written decides how it is printed, never what the channel measures.
 *
 * @param channel The channel.
 * @param index The sample's index in the trail.
 * @param seconds The sample's film second.
 */
export function describeTrailChannel(
  channel: IAutoMovieInspectionTrailChannel,
  index: number,
  seconds: number,
): string {
  if (channel.invalid?.includes(seconds) === true)
    return "not a finite number here";
  const absent: string = "no value here";
  const { resolution } = channel;
  // The unit of a pure number is not worth printing.
  const unit: string = channel.unit === "1" ? "" : channel.unit;
  switch (channel.type) {
    case "text":
      return channel.values[index] ?? absent;
    case "scalar": {
      const value: number | null = channel.values[index] ?? null;
      return value === null
        ? absent
        : formatQuantity(value, { unit, resolution });
    }
    case "vector": {
      const value: IAutoMovieVector3 | null = channel.values[index] ?? null;
      return value === null
        ? absent
        : `${vector(value)} in ${channel.space} axes`;
    }
    case "frame": {
      const value: IAutoMovieInspectionTrailChannel.IPlace | null =
        channel.values[index] ?? null;
      if (value === null) return absent;
      const { x, y, z, w } = value.rotation;
      return `${vector(value.position)}, rotation (${[x, y, z, w].map((part: number): string => formatQuantity(part)).join(", ")})`;
    }
  }

  function vector({ x, y, z }: IAutoMovieVector3): string {
    // Each component carries its unit, since a length may change to a smaller one.
    return `(${[x, y, z].map((part: number): string => formatQuantity(part, { unit, resolution })).join(", ")})`;
  }
}
