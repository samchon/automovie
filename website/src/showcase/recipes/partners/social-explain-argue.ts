import { AutoMovieMotionSignal, AutoMovieMotionSocial } from "@automovie/motions";

import { type ISceneRecipe, START, frame, mark, stand } from "../../catalog/stage";
import { pair, sideView, sign, times } from "./social";

export function recipe(_seed: number): ISceneRecipe {
  const reply = mark("explain/end");
  const line = (body: string, id: string, emphasis: number) => AutoMovieMotionSignal.speak({
    id, body, from: mark(id === "first" ? "explain/begin" : "counter/begin"),
    shapes: {
      wide: [{ of: "jawOpen", value: emphasis }],
      small: [{ of: "jawOpen", value: 0.12 }],
    },
    owns: [{ of: "jawOpen", value: 0 }], change: 0.07,
    cues: [
      { shape: "small", begin: 0.18, end: 0.38 },
      { shape: "wide", begin: 0.41, end: 0.72 },
      { shape: "small", begin: 0.76, end: 0.97 },
      { shape: "wide", begin: 1.08, end: 1.34 },
    ],
  });
  return {
    actors: pair(1.55),
    statements: [
      stand("host"), stand("guest"),
      AutoMovieMotionSocial.turnToSpeaker({
        id: "listen", from: START, lasts: 1.74, pivot: null,
        looks: [{
          frame: frame("guest", "head"), axis: { x: 0, y: 0, z: 1 }, toward: frame("host", "head"),
          within: 4, begins: 0, arrives: 0.3,
        }],
      }),
      sign("explain", "host", "openArms", times(0.65, 0.83, 0.55)),
      sign("counter", "guest", "cutTake", times(0.43, 0.3, 0.44, 2.5, 0.42), reply),
      sign("reject", "host", "shake", times(0.3, 0.18, 0.36, 1.5, 0.47), mark("counter/shown")),
      line("host", "first", 0.26), line("guest", "reply", 0.48),
    ],
    end: mark("counter/end", 0.45), camera: sideView,
    events: [
      { id: "listen/faced", label: "Turn toward the speaker" },
      { id: "explain/shown", label: "Explain with open arms" },
      { id: "counter/shown", label: "Interrupt with a cutting gesture" },
      { id: "reject/shown", label: "Shake the head" },
    ],
    checks: ["Check the speaker change and the listener's delayed reaction."],
  };
}
