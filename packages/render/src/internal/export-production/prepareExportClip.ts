import type {
  IAutoMovieExportError,
  IAutoMovieExportSource,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";
import type { IExportChannelPathTrie } from "./IExportChannelPathTrie";
import { claimExportChannelPath } from "./claimExportChannelPath";
import { exportFrameError } from "./exportFrameError";
import { exportOutputTime } from "./exportOutputTime";
import { prepareExportWorld } from "./prepareExportWorld";

/** Bind the local channel order once, before any reader can run. */
export function prepareExportClip(
  props: AutoMovieRenderExport.IClip,
): IAutoMovieResult<IAutoMovieExportSource.IClip, IAutoMovieExportError, null> {
  const { id, duration, clock }: AutoMovieRenderExport.IClip = props;
  const offset: number = clock?.sourceStartSeconds ?? 0;
  const rate: number = clock?.rate ?? 1;
  const end: number = offset + rate * duration;
  let knots: Map<number, number> | undefined;
  const errors: IAutoMovieExportError[] = [];
  const channels: IAutoMovieExportSource.IChannel[] = [];
  const seen: IExportChannelPathTrie = {
    children: new Map(),
    paths: new Set(),
  };
  if (!id.length) errors.push(exportFrameError("id", id, "a named occurrence"));
  if (duration < 0)
    errors.push(exportFrameError("duration", duration, "a finite output interval"));
  if (offset < 0)
    errors.push(exportFrameError("clock.sourceStartSeconds", offset, "a nonnegative finite opening"));
  if (rate <= 0)
    errors.push(exportFrameError("clock.rate", rate, "a positive finite rate"));
  else if (duration > 0 && offset >= 0) {
    // Guard own source-clock arithmetic (`offset + rate * duration`) against overflow.
    if (end <= offset || end === Infinity)
      errors.push(exportFrameError("clock", end, "a representable source interval"));
  }
  for (const [index, channel] of props.channels.entries()) {
    const { node, parent, path, source, times }: AutoMovieRenderExport.IResolvedChannel = channel;
    const field: string = "channels[" + index + "]";
    if (!node.length)
      errors.push(exportFrameError(field + ".node", node, "a named frame"));
    if (
      parent !== null &&
      (!parent.length ||
      parent === node ||
      path === "weights")
    )
      errors.push(exportFrameError(field + ".parent", parent, "a distinct transform parent or null"));
    // Guard own source-endpoint arithmetic (`offset + rate * duration`) against overflow.
    const output: readonly number[] = channel.timeDomain === "source" && offset >= 0 && rate > 0
      && end >= offset && end < Infinity ? times.map((
        second: number,
        i: number,
      ): number => {
        knots ??= new Map([[0, offset], [duration, end]]);
        const instant: number = exportOutputTime(second, offset, rate, duration, end);
        if (knots.has(instant) && knots.get(instant) !== second)
          errors.push(exportFrameError(field + ".times[" + i + "]", second, "a distinct output instant for each source cut"));
        else knots.set(instant, second);
        return instant;
      }) : times;
    append(
      {
        source,
        path,
        times: output,
        interpolation: channel.interpolation ?? "sampled",
      },
      field,
    );
  }
  const extra: IAutoMovieExportSource.IClip[] = [];
  for (const [index, clip] of (props.additional ?? []).entries()) {
    const field: string = "additional[" + index + "]";
    if (clip.duration !== duration)
      errors.push(exportFrameError(field + ".duration", clip.duration, "the same output duration"));
    if (!clip.channels?.length || !clip.sample)
      errors.push(exportFrameError(field, clip.id, "a complete local clip"));
    else {
      extra.push(clip);
      for (const [slot, channel] of clip.channels.entries())
        append(channel, field + ".channels[" + slot + "]");
    }
  }
  if (!channels.length && !errors.length)
    errors.push(exportFrameError("channels", 0, "at least one local property"));
  if (errors.length) return { success: false, value: null, errors };
  const world: ReturnType<typeof prepareExportWorld> | undefined =
    props.channels.length ? prepareExportWorld(props.channels) : undefined;
  const read: AutoMovieRenderExport.IClip["read"] | undefined = world
    ? props.read.bind(props)
    : undefined;
  const breaks: number[] | undefined = !world && extra.every((clip) => clip.breaks !== undefined)
    ? [...new Set(extra.flatMap((clip) => clip.breaks!))].sort((a, b) => a - b)
    : undefined;
  return {
    success: true,
    value: { id, duration, channels, sample, ...(breaks && { breaks }) },
  };

  function append(
    channel: IAutoMovieExportSource.IChannel,
    field: string,
  ): void {
    const duplicate: boolean = !claimExportChannelPath(
      seen,
      channel.source,
      channel.path,
    );
    if (!channel.source.length || duplicate)
      errors.push(
        exportFrameError(
          field + ".source",
          JSON.stringify([channel.source, channel.path]),
          "a unique addressed property",
        ),
      );
    let previous: number = -1;
    for (const [i, time] of channel.times.entries()) {
      if (time < 0 || time > duration || time <= previous)
        errors.push(exportFrameError(field + ".times[" + i + "]", time, "strictly increasing output seconds within the clip"));
      previous = time;
    }
    channels.push(channel);
  }

  function sample(
    time: number,
    side: "before" | "at" | "after",
  ): readonly ArrayLike<number>[] | IAutoMovieExportError {
    const values: ArrayLike<number>[] | IAutoMovieExportError = world
      ? world(read!(knots?.get(time) ?? offset + rate * time, side), time)
      : [];
    if ("domain" in values) return values;
    for (const clip of extra) {
      const rows: readonly ArrayLike<number>[] | IAutoMovieExportError = clip.sample!(
        time,
        side,
      );
      if ("domain" in rows) return rows;
      if (rows.length !== clip.channels!.length)
        return exportFrameError("additional", clip.id, "a row for each additional channel");
      // Two providers may borrow the same evaluator scratch.
      for (const row of rows) values.push(Array.from(row));
    }
    return values;
  }
}
