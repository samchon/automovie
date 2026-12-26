import { AutoMovieMotionAttention, AutoMovieMotionSign, AutoMovieMotionSignal } from "@automovie/motions";
import { type ISceneRecipe, START, mark, stand } from "../../catalog/stage";
import { actor, body, offset, times } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return {
    actors: [actor],
    statements: [
      stand(body),
      AutoMovieMotionAttention.attend({
        id: "near", from: START, body, toward: offset({ type: "world" }, -0.76, 1.6, 2.8),
        arrives: 0.13, follows: 0.24, lasts: 0.65,
      }),
      AutoMovieMotionAttention.attend({
        id: "far", from: mark("near/end"), body, toward: offset({ type: "world" }, 1.5, 1.68, 3.4),
        arrives: 0.15, follows: 0.32, lasts: 1.55,
      }),
      // Silent line, "We move. Now." The hand marks the two stressed words.
      AutoMovieMotionSignal.speak({
        id: "line", body, from: mark("near/turned"), change: 0.08,
        owns: [{ of: "jawOpen", value: 0 }],
        shapes: {
          round: [{ of: "jawOpen", value: 0.15 }, { of: "mouthPucker", value: 0.77 }],
          spread: [{ of: "jawOpen", value: 0.22 }, { of: "mouthStretchLeft", value: 0.36 }, { of: "mouthStretchRight", value: 0.36 }],
          shut: [{ of: "mouthClose", value: 0.86 }],
          wide: [{ of: "jawOpen", value: 0.68 }],
        },
        cues: [
          { shape: "round", begin: 0, end: 0.12 }, { shape: "spread", begin: 0.12, end: 0.32 },
          { shape: "shut", begin: 0.37, end: 0.48 }, { shape: "round", begin: 0.48, end: 0.82 },
          { shape: "shut", begin: 0.82, end: 0.91, share: 0.5 },
          { shape: "wide", begin: 1.42, end: 1.7 }, { shape: "round", begin: 1.7, end: 1.95 },
        ],
      }),
      AutoMovieMotionSign.give({
        id: "emphasis", body, from: mark("line/begin"), side: "right", sign: "beat",
        times: times(0.2, 0.18, 0.5, 1.5, 0.95),
      }),
    ],
    end: mark("far/end", 0.24),
    events: [
      { id: "line/begin", label: "We move" },
      { id: "far/arrival", label: "Eyes shift" },
      { id: "far/turned", label: "Head follows" },
      { id: "emphasis/leaves", label: "Now" },
      { id: "line/end", label: "Mouth at rest" },
    ],
    checks: [
      "Watch the mouth close before the second phrase.",
      "Compare the two downward beats with the stressed vowels.",
      "Check that the eyes find the second listener before the head turns.",
    ],
    camera: { eye: { x: -0.25, y: 1.55, z: 1.68 }, target: { x: 0, y: 1.45, z: 0 } },
  };
}
