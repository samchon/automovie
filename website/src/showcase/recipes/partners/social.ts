import type { IAutoMovieFrameReference, IAutoMovieInstantReference } from "@automovie/interface";
import {
  AutoMovieMotionAttention,
  AutoMovieMotionSign,
  type IAutoMovieMotionBend,
} from "@automovie/motions";

import { type IActor, START, frame } from "../../catalog/stage";

export function pair(apart: number): readonly IActor[] {
  return [
    { id: "host", x: 0, z: -apart / 2, facing: 0 },
    { id: "guest", x: 0, z: apart / 2, facing: 180 },
  ];
}

export const sideView = { eye: { x: -3.15, y: 1.4, z: 0.8 }, target: { x: 0, y: 1, z: 0 } };

/** The middle finger's first joint leads a fist bump. */
export function knuckles(body: string): IAutoMovieFrameReference {
  return {
    type: "offset", from: frame(body, "rightMiddleProximal"),
    by: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    },
  };
}

export function times(arrives: number, lasts: number, back: number | null, count = 1, cycle = 0.5): AutoMovieMotionSign.IResolvedTimes {
  return { arrives, lasts, back, count, cycle, keep: 1 };
}

export function sign(
  id: string, body: string, name: AutoMovieMotionSign.Name,
  timing: AutoMovieMotionSign.IResolvedTimes, from: IAutoMovieInstantReference = START,
) {
  return AutoMovieMotionSign.give({ id, body, sign: name, from, side: "right", times: timing, stood: START });
}

export function look(
  body: string, toward: IAutoMovieFrameReference, from: IAutoMovieInstantReference = START,
) {
  return AutoMovieMotionAttention.eyes({ id: body + "Gaze", body, from, toward, arrives: 0.25, lasts: null });
}

/** A closed fist or an open palm for the guessing game. */
export function hand(body: string, closed: boolean): [IAutoMovieMotionBend, ...IAutoMovieMotionBend[]] {
  const bends: IAutoMovieMotionBend[] = ["Index", "Middle", "Ring", "Little"].flatMap((digit) =>
    ["Proximal", "Intermediate", "Distal"].map((part) => ({
      coordinate: { body, of: "right" + digit + part, axis: "flexion" },
      value: closed ? 70 : 0,
    })),
  );
  return [{ coordinate: { body, of: "rightThumbProximal", axis: "flexion" }, value: closed ? 35 : 0 }, ...bends];
}
