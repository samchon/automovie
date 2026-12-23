import type { IAutoMovieRenderMotionTrailSource } from "../../draw/IAutoMovieRenderMotionTrailSource";
import type { IAutoMovieRenderTrailChannel } from "../../draw/IAutoMovieRenderTrailChannel";
import type { ITrailChannelRead } from "../diagnostic-overlays/ITrailChannelRead";

/**
 * Read one channel at a placed sample. The value is copied, so a reader may
 * return an object it uses again. A value with a number that is not finite
 * counts as none and is marked.
 */
export function readTrailChannel(
  channel: IAutoMovieRenderTrailChannel,
  sample: IAutoMovieRenderMotionTrailSource.ISample,
): ITrailChannelRead {
  switch (channel.type) {
    case "text":
      return { channel, value: channel.read(sample), invalid: false };
    case "scalar": {
      const value: number | null = channel.read(sample);
      return admit(value, value === null ? [] : [value]);
    }
    case "vector": {
      const value = channel.read(sample);
      if (value === null) return admit(null, []);
      const { x, y, z } = value;
      return admit({ x, y, z }, [x, y, z]);
    }
    case "frame": {
      const value = channel.read(sample);
      if (value === null) return admit(null, []);
      const { x, y, z } = value.position;
      const { x: i, y: j, z: k, w } = value.rotation;
      return admit(
        { position: { x, y, z }, rotation: { x: i, y: j, z: k, w } },
        [x, y, z, i, j, k, w],
      );
    }
  }

  function admit(
    value: ITrailChannelRead["value"],
    numbers: readonly number[],
  ): ITrailChannelRead {
    // A comparison with infinity is false for a NaN too.
    return numbers.every(
      (entry: number): boolean => Math.abs(entry) < Infinity,
    )
      ? { channel, value, invalid: false }
      : { channel, value: null, invalid: true };
  }
}
