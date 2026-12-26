import { AutoMovieArchetypeDoor, AutoMovieArchetypeLoad } from "@automovie/archetypes";
import { AutoMovieMotionHandling } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { grip, offset, point, reach } from "./handling";
import { satin } from "./satin";
import { hold } from "./tools";

export function recipe(seed: number): ISceneRecipe {
  const crate = AutoMovieArchetypeLoad.REFERENCE.crate;
  const nose = offset(frame("ram"), 0, crate.height / 2, crate.depth / 2);
  return {
    actors: [{ id: "performer", x: 0, z: 0, facing: 0 }],
    props: satin([
      {
        model: AutoMovieArchetypeDoor.create({ ...AutoMovieArchetypeDoor.REFERENCE, id: "door" }, seed),
        start: place(0, 0, 0.93, 180), fixed: true,
      },
      {
        model: AutoMovieArchetypeLoad.create({ id: "ram", kind: "crate", ...crate }, seed),
        start: place(0, 0.86, 0.41),
      },
    ]),
    statements: [
      stand("performer"), hold("performer", "left", frame("ram", "leftGrip")),
      AutoMovieMotionHandling.ram({
        id: "swing", from: START, guide: grip("performer", "right", frame("ram", "rightGrip")),
        arrives: 0.45, home: reach(nose, frame("door", "knockPanel"), 0.46), dwell: 0.08,
        out: reach(nose, point(0, 1.05, 0.59), 0.51), pushes: null, stance: FREE,
      }),
    ],
    end: mark("swing/end", 0.35),
    events: [
      { id: "swing/contact", label: "Take the second handle" },
      { id: "swing/home", label: "Strike the door panel" },
      { id: "swing/end", label: "Draw the crate back" },
    ],
    checks: ["Inspect the impact from the side and check that both hands follow the recoil."],
  };
}
