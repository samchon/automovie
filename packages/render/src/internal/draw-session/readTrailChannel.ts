import type { IAutoMovieRenderMotionTrailSource } from "../../draw/IAutoMovieRenderMotionTrailSource";
import type { IAutoMovieRenderTrailChannel } from "../../draw/IAutoMovieRenderTrailChannel";
import type { ITrailChannelRead } from "../diagnostic-overlays/ITrailChannelRead";

/**
 * Read one channel at a placed sample. The value is copied, so a reader may
 * return an object it uses again.
 */
export function readTrailChannel(
  channel: IAutoMovieRenderTrailChannel,
  sample: IAutoMovieRenderMotionTrailSource.ISample,
): ITrailChannelRead {
  switch (channel.type) {
    case "text":
    case "scalar":
      return { channel, value: channel.read(sample) };
    case "vector": {
      const value = channel.read(sample);
      if (value === null) return { channel, value };
      const { x, y, z } = value;
      return { channel, value: { x, y, z } };
    }
    case "frame": {
      const value = channel.read(sample);
      if (value === null) return { channel, value };
      const { x, y, z } = value.position;
      const { x: i, y: j, z: k, w } = value.rotation;
      return {
        channel,
        value: { position: { x, y, z }, rotation: { x: i, y: j, z: k, w } },
      };
    }
  }
}
