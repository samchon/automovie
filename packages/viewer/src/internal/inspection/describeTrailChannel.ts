import type {
  IAutoMovieInspectionTrailChannel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareQuantityFormat } from "./prepareQuantityFormat";

/**
 * Print a channel's value at one sample with its unit. Only how the value is
 * written decides how it is printed, never what the channel measures.
 *
 * @param channel The channel.
 * @param index The sample's index in the trail.
 * @param prepare Number formatting shared by the panel's channels.
 */
export function describeTrailChannel(
  channel: IAutoMovieInspectionTrailChannel,
  index: number,
  prepare: typeof prepareQuantityFormat = prepareQuantityFormat,
): string {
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
        : prepare({ unit, resolution })(value);
    }
    case "vector": {
      const value: IAutoMovieVector3 | null = channel.values[index] ?? null;
      if (value === null) return absent;
      const format: (part: number) => string = prepare({
        unit,
        resolution,
      });
      return `(${format(value.x)}, ${format(value.y)}, ${format(value.z)}) in ${channel.space} axes`;
    }
    case "frame": {
      const value: IAutoMovieInspectionTrailChannel.IPlace | null =
        channel.values[index] ?? null;
      if (value === null) return absent;
      const formatPos: (part: number) => string = prepare({
        unit,
        resolution,
      });
      const formatRot: (part: number) => string = prepare({});
      const { x: px, y: py, z: pz } = value.position;
      const { x, y, z, w } = value.rotation;
      return `(${formatPos(px)}, ${formatPos(py)}, ${formatPos(pz)}), rotation (${formatRot(x)}, ${formatRot(y)}, ${formatRot(z)}, ${formatRot(w)})`;
    }
  }
}
