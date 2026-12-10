import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { INSPIRATION } from "./prepare-breath/INSPIRATION";
import { TIDAL } from "./prepare-breath/TIDAL";
import { restingRate } from "./prepare-breath/restingRate";

/** Bind quiet breathing to the open gaps after grounded, free poses. */
export function prepareHumanLivingIdle(
  person: IAutoMovieMotionHumanSegment.IPerson,
): IAutoMovieMotionHumanSegment.IIdle | undefined {
  const { body } = person.performer;
  const spans: Map<number, number> = new Map();
  for (const [i, segment] of person.segments.entries()) {
    const { context, end, motion, offset, params } = segment;
    const next: number = person.segments[i + 1]?.entryTime ?? Infinity;
    const base = motion.ends ?? context.entry.base;
    if (next <= end ||
        (base.kind !== "standing" && base.kind !== "seated") ||
        ("sway" in params && params.sway === 0)) continue;
    const contacts = motion.contacts.filter(({ start, end: stop }) =>
      offset + start * motion.end <= end && end <= offset + stop * motion.end);
    if (contacts.some(({ part }) => part === "leftHand" || part === "rightHand")) continue;
    if (person.holds.some(({ start, end: stop }) => start <= end && stop > end)) continue;
    if (person.layers.some(({ layer, start, end: stop }) =>
      layer.name === "breath" && start < next && stop > end)) continue;
    spans.set(end, next);
  }
  const seed = person.segments[0]?.context.random("living-idle");
  if (spans.size === 0 || seed === undefined) return undefined;
  const rate: number = restingRate(seed.stream("rate")) / 60;
  const phase: number = seed.stream("phase").float(0);
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  // A fifth of the existing tidal angles keeps the default hold's travel
  // below a centimetre without introducing movement in the pelvis or feet.
  const scale: number = 0.2;
  const fade: number = 0.4;
  return {
    at(end, time): number {
      const next: number | undefined = spans.get(end);
      if (next === undefined || time <= end || time >= next) return 0;
      const turns: number = phase + rate * time;
      const u: number = turns - Math.floor(turns);
      const breath: number = u < INSPIRATION
        ? share(u / INSPIRATION)
        : share((1 - u) / (1 - INSPIRATION));
      return scale * breath * share(Math.min(time - end, next - time) / fade);
    },
    moves(start, end): boolean {
      if (start === end) return false;
      for (const [open, close] of spans)
        if (open < end && close > start) return true;
      return false;
    },
    add(posture, amount): IAutoMovieMotionHumanPosture {
      const joints: IAutoMovieMotionHumanPosture["joints"] = { ...posture.joints };
      for (const [bone, { x, y, z }] of TIDAL) {
        const before = joints[bone];
        if (before === undefined) continue;
        const joint: IAutoMovieJointPose = body.projection.values(
          bone,
          before[0] + x * amount,
          before[1] + y * amount,
          before[2] + z * amount,
        );
        joints[bone] = [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
      }
      return { ...posture, joints };
    },
  };
}
