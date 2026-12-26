import { AutoMovieMotionHandling, AutoMovieMotionPosture, AutoMovieMotionSocial } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, stand } from "../../catalog/stage";
import { offset, reach, withdraw } from "./handling";
import { hand, pair, sideView } from "./social";

export function recipe(_seed: number): ISceneRecipe {
  const pose = (body: string, height: number) => ({
    end: frame(body, "rightPalm"), target: offset(frame(body, "chest"), -0.14, height, 0.35),
  });
  const top = (body: string) => {
    const { end, target } = pose(body, 0.04);
    return reach(end, target, 0.5);
  };
  return {
    actors: pair(1.22),
    statements: [
      stand("host"), stand("guest"),
      AutoMovieMotionHandling.bring({ id: "ready", from: START, brings: [top("host"), top("guest")], stays: 0 }),
      ...["host", "guest"].map((body) => AutoMovieMotionPosture.show({
        id: body + "Fist", from: START, bends: hand(body, true),
        arrives: mark("ready/brought"), lasts: mark("round/thrown"),
      })),
      AutoMovieMotionSocial.rockPaperScissors({
        id: "round", from: mark("ready/end"), stance: FREE,
        pumps: {
          period: { least: 0.5, most: 0.5 }, count: 3, touches: [],
          places: [
            { ...pose("host", -0.18), share: 0.5, sets: 1 },
            { ...pose("guest", -0.18), share: 0.5, sets: 1 },
            { ...pose("host", 0.04), share: 1, sets: null },
            { ...pose("guest", 0.04), share: 1, sets: null },
          ],
        },
        places: [{ ...pose("host", -0.18), stance: FREE }, { ...pose("guest", -0.18), stance: FREE }],
        signs: [...hand("host", true), ...hand("guest", false)], opens: 0.2, stays: 1,
        returns: [withdraw("host", "right"), withdraw("guest", "right")],
      }),
    ],
    camera: sideView, end: mark("round/end", 0.25),
    events: [
      { id: "ready/brought", label: "Raise fists" },
      { id: "round/thrown", label: "Third beat" },
      { id: "round/shown", label: "Paper beats rock" },
    ],
    checks: ["Compare the three upbeats and the simultaneous reveal of the open hand and fist."],
  };
}
