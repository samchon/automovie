import type { IAutoMovieFrameReference, IAutoMovieInstantReference } from "@automovie/interface";
import { AutoMovieMotionContact, type AutoMovieMotionHandling, AutoMovieMotionPosture } from "@automovie/motions";

import { FREE, START, frame, place } from "../../catalog/stage";

/** Each delay starts when the preceding touch releases. */
export function voice(
  id: string, end: IAutoMovieFrameReference, instrument: string,
  first: readonly [string, number, number], ...rest: readonly (readonly [string, number, number])[]
): AutoMovieMotionHandling.IPlay.IVoice {
  const touch = ([site, when, lasts]: readonly [string, number, number]) => ({
    on: frame(instrument, site), when, lasts,
  });
  return { id, end, sites: [touch(first), ...rest.map(touch)], clear: 0.018, force: null };
}

export function take(body: string, hand: "left" | "right", prop: string, site = "grip") {
  return AutoMovieMotionContact.bear({
    id: prop + "InHand", from: START, pose: FREE, balanced: [], lasts: null,
    ends: [{ a: frame(prop, site), b: frame(body, hand + "Palm") }],
  });
}

/** A small torso pulse under the hands. */
export function pulse(body: string, from: IAutoMovieInstantReference, period: number, count: number) {
  return AutoMovieMotionPosture.groove({
    id: "pulse", from, period: { least: period, most: period }, count,
    voices: [{
      body, phase: 0, pace: { type: "eased" },
      keys: [
        { share: 0, values: [{ of: "chest", axis: "flexion", value: 0 }] },
        { share: 0.45, values: [{ of: "chest", axis: "flexion", value: 6 }] },
        { share: 1, values: [{ of: "chest", axis: "flexion", value: 0 }] },
      ],
    }],
  });
}

export function point(x: number, y: number, z: number) {
  return { type: "offset", from: { type: "world" }, by: place(x, y, z).place } as const;
}
