import {
  AutoMovieGeometryAnimationChannelsOperations,
  AutoMovieGeometryLightChannelProperties,
} from "@automovie/geometry";
import type {
  IAutoMovieClip,
  IAutoMovieExportError,
  IAutoMovieExportSource,
  IAutoMovieLight,
  IAutoMovieLightChannelProperty,
  IAutoMovieLightPointer,
  IAutoMovieResult,
  IAutoMovieSampledChannel,
  IAutoMovieTrack,
} from "@automovie/interface";
import { AutoMovieKinematicsSequence } from "@automovie/kinematics";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";
import type { IExportChannelPathTrie } from "./IExportChannelPathTrie";
import type { IExportCut } from "./IExportCut";
import { claimExportChannelPath } from "./claimExportChannelPath";
import { exportFrameError } from "./exportFrameError";
import { exportOutputTime } from "./exportOutputTime";
import { repeatExportTrack } from "./repeatExportTrack";

/**
 * Keep exact authored cut identities across the inverse and forward shot clock.
 *
 * A looping clip is written out over the whole interval.
 */
export function prepareExportOptics(
  props: AutoMovieRenderExport.IOptics,
): IAutoMovieResult<IAutoMovieExportSource.IClip, IAutoMovieExportError, null> {
  const { id, duration, clock, scene, shot }: AutoMovieRenderExport.IOptics = props;
  const offset: number = clock?.sourceStartSeconds ?? 0;
  const rate: number = clock?.rate ?? 1;
  const end: number = offset + duration * rate;
  const errors: IAutoMovieExportError[] = [];
  if (!id.length) errors.push(exportFrameError("id", id, "a named occurrence"));
  if (duration < 0)
    errors.push(exportFrameError("duration", duration, "a finite nonnegative duration"));
  // Reject invalid shot-clock bounds or own arithmetic overflow in `offset + duration * rate`.
  if (
    offset < 0 ||
    rate <= 0 ||
    end === Infinity ||
    (duration > 0 &&
    end <= offset)
  )
    errors.push(exportFrameError("clock", end, "a representable forward shot interval"));
  if (errors.length) return { success: false, value: null, errors };
  const channels: IAutoMovieExportSource.IChannel[] = [];
  const samplers: AutoMovieKinematicsSequence.ISampleClip[] = [];
  const knots: Map<number, number> = new Map([
    [0, offset],
    [duration, end],
  ]);
  const cuts: ReadonlyMap<number, IExportCut>[] = [];
  const seen: IExportChannelPathTrie = {
    children: new Map(),
    paths: new Set(),
  };
  const lights: Map<string, IAutoMovieLight> = new Map(
    scene.lights.map((light: IAutoMovieLight): [string, IAutoMovieLight] => [
      light.id,
      light,
    ]),
  );
  if (shot.cameraMotion) append(shot.cameraMotion, "cameraMotion", true);
  for (const [index, clip] of (shot.lightMotions ?? []).entries())
    append(clip, `lightMotions[${index}]`, false);
  if (!channels.length && !errors.length)
    errors.push(exportFrameError("shot", id, "at least one animated camera or light"));
  if (errors.length) return { success: false, value: null, errors };
  return { success: true, value: { id, duration, channels, sample } };

  function append(clip: IAutoMovieClip, field: string, camera: boolean): void {
    // One cycle on its own clock, read where a loop has its keys.
    let cycle: AutoMovieKinematicsSequence.ISampleClip;
    try {
      samplers.push(AutoMovieKinematicsSequence.prepareSampleClip(clip));
      cycle =
        AutoMovieKinematicsSequence.prepareSampleClip({ ...clip, loop: "none" });
    } catch (error) {
      if (!(error instanceof Error &&
        "path" in error &&
        "kind" in error))
        throw error;
      errors.push(
        exportFrameError(
          field,
          clip.id,
          "an admitted clip with unique, sampleable tracks",
        ),
      );
      return;
    }
    for (const [slot, track] of clip.tracks.entries()) {
      const path: string = field + ".tracks[" + slot + "]";
      const target: ReturnType<typeof binding> = binding(track, camera);
      if (!target) {
        errors.push(
          exportFrameError(
            path + ".channel",
            clip.id,
            "a compatible staged optical property",
          ),
        );
        continue;
      }
      if (!claimExportChannelPath(seen, target.source, target.path))
        errors.push(
          exportFrameError(
            path,
            JSON.stringify([target.source, target.path]),
            "one final curve per staged property",
          ),
        );
      const interpolation: IAutoMovieExportSource.IChannel["interpolation"] =
        track.interpolation === "step"
          ? "STEP"
          : track.interpolation === "linear"
            ? "LINEAR"
            : "sampled";
      if (clip.loop !== "none" && clip.duration > 0) {
        const written: ReturnType<typeof repeatExportTrack> = repeatExportTrack({
          track, clip, start: offset, end,
          instant: (second: number): number =>
            exportOutputTime(second, offset, rate, duration, end),
          read: (second: number): number[] => cycle.sample(second)[slot]!.value,
        });
        if (written === null)
          errors.push(
            exportFrameError(
              path + ".times",
              clip.duration,
              "a distinct output second for every cut of every cycle",
            ),
          );
        cuts.push(written?.cuts ?? new Map());
        channels.push({
          ...target,
          times: written?.times ?? [],
          interpolation,
        });
        continue;
      }
      const times: number[] = [];
      const limits: Map<number, IExportCut> = new Map();
      const width: number = track.values.length / track.times.length;
      for (const [index, second] of track.times.entries()) {
        if (second < offset || second > end) continue;
        const instant: number = exportOutputTime(
          second,
          offset,
          rate,
          duration,
          end,
        );
        if (knots.has(instant) && knots.get(instant) !== second) {
          errors.push(
            exportFrameError(
              path + ".times",
              second,
              "a distinct output second for every cut",
            ),
          );
          continue;
        }
        knots.set(instant, second);
        times.push(instant);
        if (track.interpolation === "step" && index > 0)
          limits.set(instant, {
            before: track.values.slice(width * (index - 1), width * index),
          });
      }
      cuts.push(limits);
      channels.push({ ...target, times, interpolation });
    }
  }

  function binding(
    track: IAutoMovieTrack,
    camera: boolean,
  ): Pick<IAutoMovieExportSource.IChannel, "source" | "path"> | undefined {
    const { channel }: IAutoMovieTrack = track;
    if (camera) {
      if (channel.kind !== "node" || channel.node !== shot.camera
        || (channel.path !== "translation" && channel.path !== "rotation")
        || !scene.cameras.some((entry: typeof scene.cameras[number]): boolean => entry.id === shot.camera))
        return undefined;
      return {
        source: ["scene", scene.id, "camera", shot.camera],
        path: channel.path,
      };
    }
    if (channel.kind !== "pointer") return undefined;
    const target: IAutoMovieLightPointer | null = AutoMovieGeometryAnimationChannelsOperations.parseAnimationLightPointer(
      channel.pointer,
    );
    if (!target) return undefined;
    const light: IAutoMovieLight | undefined = lights.get(target.light);
    const law: IAutoMovieLightChannelProperty = AutoMovieGeometryLightChannelProperties[target.property];
    if (
      !light ||
      light.type === "area" ||
      target.property === "width" ||
      target.property === "height" ||
      !law.carries(light.type) ||
      channel.valueType !== law.valueType
    )
      return undefined;
    return {
      source: ["scene", scene.id, "light", target.light],
      path: target.property === "position" ? "translation" : target.property,
    };
  }

  function sample(
    seconds: number,
    side: "at" | "before" | "after",
  ): number[][] {
    const source: number = knots.get(seconds) ?? offset + seconds * rate;
    const values: number[][] = [];
    for (const sampler of samplers) {
      const rows: IAutoMovieSampledChannel[] = sampler.sample(source);
      for (const row of rows) {
        const index: number = values.length;
        const cut: IExportCut | undefined = cuts[index]!.get(seconds);
        const value: number[] =
          (side === "before" ? cut?.before : cut?.at) ?? row.value;
        values.push(
          channels[index]!.path === "coneAngle"
            ? [value[0]! * Math.PI / 180]
            : value,
        );
      }
    }
    return values;
  }
}
