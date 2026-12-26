import { AutoMovieMotionPosture, AutoMovieMotionSocial } from "@automovie/motions";

import { grasp } from "../../catalog/grasp";
import { FREE, type ISceneRecipe, START, frame, mark, stand } from "../../catalog/stage";
import { reverse, withdraw } from "./handling";
import { hand, knuckles, pair, sideView, sign, times } from "./social";

export function recipe(_seed: number): ISceneRecipe {
  const join = (fist: boolean) => ({
    a: fist ? knuckles("host") : frame("host", "rightPalm"),
    b: reverse(fist ? knuckles("guest") : frame("guest", "rightPalm")),
    hold: { turnY: { type: "open" } as const },
  });
  return {
    actors: pair(0.85),
    statements: [
      stand("host"), stand("guest"),
      AutoMovieMotionSocial.secretHandshake({
        id: "salute", from: START, stance: FREE,
        beats: [
          {
            meets: [{ grip: join(false), closes: grasp("host", "guest") }],
            arrives: 0.58, loads: 0.2, stays: 0.46, draws: [], pose: FREE,
          },
          {
            meets: [{ grip: join(true), closes: null }],
            arrives: 1.15, loads: 0.04, stays: 0.14, draws: [], pose: FREE,
          },
        ],
        returns: [withdraw("host", "right"), withdraw("guest", "right")],
      }),
      ...["host", "guest"].flatMap((body) => [
        sign(body + "Snap", body, "snap", times(0.32, 0.12, null, 0.5, 0.12), mark("salute/leaves0")),
        AutoMovieMotionPosture.show({
          id: body + "Fist", from: mark(body + "Snap/end"),
          arrives: mark("salute/contact1"), lasts: mark("salute/leaves1"), bends: hand(body, true),
        }),
      ]),
    ],
    camera: sideView, end: mark("salute/end", 0.24),
    events: [
      { id: "salute/contact0", label: "Clasp hands" },
      { id: "hostSnap/shown", label: "Snap together" },
      { id: "salute/contact1", label: "Bump fists" },
    ],
    checks: ["Check the clasp opens before the snap and the knuckles lead the second contact."],
  };
}
