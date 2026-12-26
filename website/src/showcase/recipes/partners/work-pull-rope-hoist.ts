import { AutoMovieArchetypeCord, AutoMovieArchetypeLoad } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionReach } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { grip, offset, point, reach } from "./handling";
import { satin } from "./satin";

export function recipe(seed: number): ISceneRecipe {
  const line = AutoMovieArchetypeCord.REFERENCE.rope;
  const upright = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
  const length = 1.94;
  const raise = 0.32;
  const pull = (side: "left" | "right", station: number, from: typeof START) =>
    AutoMovieMotionContact.hold({
      id: side, from, arrives: 0.43, lasts: 0.72, stance: FREE,
      ...grip("worker", side, offset(frame("rope"), station, line.diameter / 2, 0), line.diameter / 2),
    });
  return {
    actors: [{ id: "worker", x: 0, z: 0, facing: 0 }],
    props: satin([
      {
        model: AutoMovieArchetypeCord.create({ ...line, model: "rope", length }, seed),
        start: { in: { type: "world" }, place: { position: { x: 0, y: 1.42, z: 0.39 }, rotation: upright } },
      },
      {
        model: AutoMovieArchetypeLoad.create({ ...AutoMovieArchetypeLoad.REFERENCE.crate, id: "load", kind: "crate" }, seed),
        start: place(0.68, 0, 0.56),
      },
      {
        model: AutoMovieArchetypeCord.create({ ...line, id: "sling", model: "rope", length }, seed),
        start: { in: { type: "world" }, place: { position: { x: 0.68, y: 0.28 + length / 2, z: 0.56 }, rotation: upright } },
      },
    ]),
    statements: [
      stand("worker"), pull("right", 0.12, START), pull("left", 0.12 + raise, mark("right/end")),
      AutoMovieMotionContact.hold({
        id: "sling", from: START, a: frame("load", "top"), b: frame("sling", "secondEnd"), lasts: null, stance: FREE,
      }),
      ...([0, 1] as const).map((index) => {
        const side = index === 0 ? "right" : "left";
        return AutoMovieMotionReach.through({
          id: side + "Draw", from: mark(side + "/contact"),
          targets: [reach(frame("rope"), point(0, 1.42 - (index + 1) * raise, 0.39), 0.72)],
        });
      }),
      AutoMovieMotionReach.through({
        id: "lift", from: mark("right/contact"),
        targets: [
          { ...reach(frame("load"), point(0.68, raise, 0.56), 0.72), arrives: mark("right/end") },
          { ...reach(frame("load"), point(0.68, raise, 0.56), 0.43), arrives: mark("left/contact") },
          { ...reach(frame("load"), point(0.68, 2 * raise, 0.56), 0.72), arrives: mark("left/end") },
        ],
      }),
    ],
    end: mark("lift/end", 0.23),
    events: [
      { id: "right/contact", label: "Take the line" },
      { id: "right/end", label: "Finish the first pull" },
      { id: "left/contact", label: "Change hands" },
      { id: "lift/end", label: "Raise the load another step" },
    ],
    checks: ["Watch the two straight runs of rope travel in opposite directions in time with each pull."],
  };
}
