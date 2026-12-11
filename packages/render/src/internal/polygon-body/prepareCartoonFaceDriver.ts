import { AutoMovieEngineRandom } from "@automovie/engine";
import type { IAutoMovieRandom, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { MathUtils, Quaternion, Vector3 } from "three";

import { AutoMovieRenderHumanCartoon } from "../../scene/AutoMovieRenderHumanCartoon";
import type { ICartoonFaceChannels } from "./ICartoonFaceChannels";
import { prepareCartoonFaceChannels } from "./prepareCartoonFaceChannels";

/**
 * Prepare independent cue and blink sampling in film seconds.
 *
 * Blink frequency follows the task means in Bentivoglio et al., Movement
 * Disorders 12(6), 1997, DOI 10.1002/mds.870120629. One seeded onset per mean interval preserves the
 * preset cadence. Closure and opening take 0.08 and 0.16 seconds. Forward
 * gaze follows VRM 1.0's world-to-head projection on Polygon Man's axes.
 * {@link https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_vrm-1.0/lookAt.md#yaw-and-pitch-in-lookat-space}
 */
export function prepareCartoonFaceDriver(
  props: AutoMovieRenderHumanCartoon.IFaceDriverProps,
): AutoMovieRenderHumanCartoon.FaceDriver {
  const mode: NonNullable<AutoMovieRenderHumanCartoon.IFaceDriverProps["blink"]> = props.blink ?? "none";
  const period: number = mode === "none" ? Infinity : 60 / (
    mode === "focused" ? 4.5 : mode === "rest" ? 17 : 26
  );
  const random: IAutoMovieRandom = AutoMovieEngineRandom.createRandom(
    AutoMovieEngineRandom.deriveSeed(props.seed, "cartoon-blink"),
  );
  const neutral: ICartoonFaceChannels = prepareCartoonFaceChannels();
  const cues: readonly AutoMovieRenderHumanCartoon.IFaceCue[] = (props.cues ?? []).map(
    (cue: AutoMovieRenderHumanCartoon.IFaceCue): AutoMovieRenderHumanCartoon.IFaceCue => ({ ...cue }),
  );
  const channels: ICartoonFaceChannels[] = cues.map(prepareCartoonFaceChannels);
  let previousStart: number = -Infinity;
  let previousEnd: number = 0;
  for (const [index, cue] of cues.entries()) {
    const ease: number = cue.ease ?? 0;
    const hold: number = cue.hold ?? 0;
    const end: number = cue.at + ease + hold;
    if (!Number.isFinite(end) || !(ease >= 0 && hold >= 0) ||
        cue.at <= previousStart || cue.at < previousEnd)
      throw new RangeError(`Cartoon cue ${index} requires a finite, ordered, non-overlapping film interval`);
    previousStart = cue.at;
    previousEnd = end;
  }
  const gazeAt: AutoMovieRenderHumanCartoon.IFaceDriverProps["gazeAt"] = props.gazeAt;
  return (filmTime: number, head: IAutoMovieRigidTransform): AutoMovieRenderHumanCartoon.IFaceSample => {
    if (!Number.isFinite(filmTime)) throw new RangeError("Cartoon sampling requires a finite film second");
    let first: number = 0;
    let last: number = cues.length;
    while (first < last) {
      const middle: number = Math.floor((first + last) / 2);
      if (cues[middle]!.at <= filmTime) first = middle + 1;
      else last = middle;
    }
    const cue: AutoMovieRenderHumanCartoon.IFaceCue | undefined = cues[first - 1];
    const ease: number = cue?.ease ?? 0;
    const blend: number = cue === undefined || ease === 0 ? 1 : MathUtils.smoothstep(filmTime - cue.at, 0, ease);
    const before: ICartoonFaceChannels = channels[first - 2] ?? neutral;
    const after: ICartoonFaceChannels = channels[first - 1] ?? neutral;

    let blink: number = 0;
    if (mode !== "none" && filmTime >= 0) {
      const interval: number = Math.floor(filmTime / period);
      const onset: number = interval * period + random.float(interval) * (period - 0.24);
      const elapsed: number = filmTime - onset;
      blink = elapsed < 0.08
        ? MathUtils.smoothstep(elapsed, 0, 0.08)
        : 1 - MathUtils.smoothstep(elapsed, 0.08, 0.24);
    }
    const units: AutoMovieRenderHumanCartoon.IUnitIntensity[] = [];
    for (const unit of AutoMovieRenderHumanCartoon.SUPPORTED_UNITS) {
      const previous: readonly [number, number] | undefined = before.units.get(unit);
      const current: readonly [number, number] | undefined = after.units.get(unit);
      for (const [index, side] of (["left", "right"] as const).entries()) {
        const authored: number = MathUtils.lerp(previous?.[index] ?? 0, current?.[index] ?? 0, blend);
        const intensity: number = unit === "eyesClosed" ? Math.max(authored, blink) : authored;
        if (intensity > 0) units.push({ unit, side, intensity });
      }
    }
    const target: IAutoMovieVector3 | undefined = gazeAt?.(filmTime);
    const headPose: AutoMovieRenderHumanCartoon.IHeadPose = {
      jaw: {
        opening: MathUtils.lerp(before.jaw.opening, after.jaw.opening, blend),
        protrusion: MathUtils.lerp(before.jaw.protrusion, after.jaw.protrusion, blend),
        lateralExcursion: MathUtils.lerp(before.jaw.lateralExcursion, after.jaw.lateralExcursion, blend),
      },
    };
    if (target !== undefined) {
      const offset: Vector3 = new Vector3(target.x - head.position.x, target.y - head.position.y, target.z - head.position.z)
        .applyQuaternion(new Quaternion(head.rotation.x, head.rotation.y, head.rotation.z, head.rotation.w).invert());
      if (offset.x >= 0) {
        const gaze: AutoMovieRenderHumanCartoon.IEyeGaze = {
          horizontal: Math.round(MathUtils.clamp(MathUtils.radToDeg(Math.atan2(offset.z, offset.x)), -30, 30) * 2) / 2,
          vertical: Math.round(MathUtils.clamp(MathUtils.radToDeg(Math.atan2(offset.y, Math.hypot(offset.x, offset.z))), -20, 20) * 2) / 2,
        };
        headPose.eyes = { left: gaze, right: gaze };
      }
    }
    return { head: headPose, expression: { units } };
  };
}
