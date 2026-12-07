import {
  AutoMovieEngineMotionKeyChannels,
  AutoMovieEngineMotionKeyCurve,
  type IAutoMovieEngineMotionKeyChannelScalar,
} from "@automovie/engine";

import { requireHumanKeyCurve } from "../prepared-tracks/requireHumanKeyCurve";
import type { IViaPoints } from "./IViaPoints";

/**
 * Prepare coordinate curves through timed keys.
 *
 * Consecutive stops use quintic minimum jerk. Segments with pass keys use
 * modified Akima tangents limited to the Fritsch-Carlson (1980) region.
 * Each coordinate stays between the segment's endpoints.
 */
export function prepareViaPoints(
  times: readonly number[],
  coordinates: readonly (readonly number[])[],
  types: readonly ("stop" | "pass")[],
): IViaPoints {
  type Interpolation = IAutoMovieEngineMotionKeyChannelScalar["interpolation"];
  const interpolation: Interpolation = types.map(
    (type: "stop" | "pass"): Interpolation[number] => ({ type }),
  );
  const channels: IAutoMovieEngineMotionKeyChannelScalar[] = (
    coordinates[0] ?? []
  ).map(
    (_: number, c: number): IAutoMovieEngineMotionKeyChannelScalar => ({
      type: "scalar",
      values: coordinates.map((row: readonly number[]): number => row[c]!),
      interpolation,
    }),
  );
  const prepared: AutoMovieEngineMotionKeyChannels.IPrepared<
    IAutoMovieEngineMotionKeyChannelScalar[]
  > = requireHumanKeyCurve(
    AutoMovieEngineMotionKeyChannels.prepare({ times, channels, peak: false }),
  );
  const curves: readonly AutoMovieEngineMotionKeyCurve.IPrepared[] =
    prepared.channels;
  interface IValueSelection {
    readonly channel: number;
    readonly demand: "value";
  }
  const at: (time: number) => readonly number[] = requireHumanKeyCurve(
    prepared.prepareRead(curves.map(
      (_: AutoMovieEngineMotionKeyCurve.IPrepared, channel: number): IValueSelection =>
        ({ channel, demand: "value" }),
    )),
  );
  return { at, curves };
}
