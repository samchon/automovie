import { AutoMovieArchetypeFloorCushion } from "@automovie/archetypes";
import { AutoMovieMotionKneel } from "@automovie/motions";

import { START, frame, mark, place, type ISceneRecipe } from "../../catalog/stage";

export function recipe(seed: number): ISceneRecipe {
  const cushion = AutoMovieArchetypeFloorCushion.REFERENCE.zabuton;
  return {
    actors: [{ id: "guest", x: 0, y: cushion.thickness, z: 0, facing: 0 }],
    props: [{
      model: AutoMovieArchetypeFloorCushion.create({
        ...cushion, id: "pad", kind: "zabuton", length: 1.25, width: 0.82,
      }, seed),
      fixed: true, start: place(0, 0, -0.18),
    }],
    statements: [
      AutoMovieMotionKneel.kneel({
        id: "fold", body: "guest", from: START, side: "left", on: "heels", braced: false,
        ground: { type: "offset", from: frame("pad", "seat"), by: place(0, 0, -0.445).place },
        seconds: { step: 0.6, lower: 0.94, settle: 1.22, hold: 1.55 },
      }),
    ],
    end: mark("fold/kept", 0.15),
    events: [
      { id: "fold/down", label: "First knee" },
      { id: "fold/second", label: "Both knees" },
      { id: "fold/settled", label: "Sit on the heels" },
      { id: "fold/kept", label: "Stillness" },
    ],
    checks: ["Inspect the gap from seat to heels.", "Check the toes remain on the cushion."],
  };
}
