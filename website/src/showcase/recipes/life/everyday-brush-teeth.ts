import { AutoMovieArchetypeToothbrush } from "@automovie/archetypes";
import { AutoMovieMotionReach } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark, stand } from "../../catalog/stage";
import { actor, body, offset, pivot } from "./performer";
import { carry } from "./handheld";

export function recipe(seed: number): ISceneRecipe {
  const bristles = frame("brush", "face");
  const mouth = frame(body, "mouth");
  return {
    actors: [actor],
    props: [
      { model: AutoMovieArchetypeToothbrush.create({ id: "brush", ...AutoMovieArchetypeToothbrush.REFERENCE }, seed) },
    ],
    statements: [
      stand(body),
      carry("brush"),
      AutoMovieMotionReach.bring({
        id: "raise", from: START, end: bristles, target: offset(mouth, 0.024, 0, 0),
        arrives: 0.9, hold: pivot, stance: FREE,
      }),
      AutoMovieMotionReach.repeat({
        id: "scrub", from: mark("raise/arrival"), period: { prefers: 0.47 }, count: 6, touches: [],
        places: [
          { end: bristles, target: offset(mouth, -0.024, 0, 0), share: 0.5, sets: 1, hold: pivot },
          { end: bristles, target: offset(mouth, 0.024, 0, 0), share: 1, sets: null, hold: pivot },
        ],
      }),
      AutoMovieMotionReach.bring({
        id: "away", from: mark("scrub/end"), end: bristles, target: offset(mouth, 0, 0.16, -0.14),
        arrives: 0.63, hold: pivot, stance: FREE,
      }),
    ],
    end: mark("away/arrival", 0.32),
    events: [
      { id: "raise/arrival", label: "Bristles at lips" },
      { id: "scrub/end", label: "Six passes" },
      { id: "away/arrival", label: "Draw away" },
    ],
    checks: [
      "Check that the bristles follow the mouth across all six passes.",
      "Watch the handle stay in the right palm as the brush lowers.",
    ],
    camera: { eye: { x: -0.47, y: 1.56, z: 1.28 }, target: { x: 0, y: 1.49, z: 0.13 } },
  };
}
