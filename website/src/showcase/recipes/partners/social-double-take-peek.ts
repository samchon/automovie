import { AutoMovieArchetypeWall } from "@automovie/archetypes";
import { AutoMovieMotionSocial } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { offset, point, reach } from "./handling";

export function recipe(seed: number): ISceneRecipe {
  const head = frame("watcher", "head");
  const here = { type: "held", at: START, frame: head } as const;
  const across = { frame: head, axis: { x: 0, y: 0, z: 1 }, toward: point(-0.76, 1.54, 1.3), within: 4 };
  return {
    actors: [{ id: "watcher", x: 0, z: 0, facing: 0 }],
    props: [{
      model: AutoMovieArchetypeWall.create({ ...AutoMovieArchetypeWall.REFERENCE.full, id: "wall", kind: "full" }, seed),
      fixed: true, start: place(1.1, 0, 0.38),
    }],
    statements: [
      stand("watcher"),
      AutoMovieMotionSocial.peek({
        id: "peek", from: START, leans: reach(head, offset(here, -0.28, -0.08, 0.1), 0.62),
        looks: [across], rests: [], stays: 0.53, returns: [reach(head, here, 0.43)], stance: FREE,
      }),
      AutoMovieMotionSocial.doubleTake({
        id: "again", from: mark("peek/end"),
        takes: [
          { looks: [{ ...across, toward: point(0.8, 1.29, 1) }], arrives: 0.35, stays: 0.22, shows: null },
          { looks: [across], arrives: 0.23, stays: 0.6, shows: null },
        ],
      }),
    ],
    end: mark("again/end", 0.17),
    camera: { eye: { x: -1.6, y: 1.63, z: 1.2 }, target: { x: 0, y: 1.41, z: 0.18 } },
    events: [
      { id: "peek/out", label: "Lean past the edge" },
      { id: "again/arrival0", label: "Look away" },
      { id: "again/arrival1", label: "Snap back" },
    ],
    checks: ["Watch the edge of the wall against the cheek and shoulder."],
  };
}
