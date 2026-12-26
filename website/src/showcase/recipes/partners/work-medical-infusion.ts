import { AutoMovieArchetypeCord, AutoMovieArchetypeInfusionStand, AutoMovieArchetypeZipperPouch } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionHandling } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { bench, grip, offset, reach, rest } from "./handling";
import { satin } from "./satin";
import { look } from "./social";

export function recipe(seed: number): ISceneRecipe {
  const station = offset(frame("bench", "top"), -0.16, 0, -0.14);
  const seam = offset(frame("pouch"), 0, 0.19, 0);
  const hook = frame("stand", "bagHook0");
  return {
    actors: [{ id: "attendant", x: 0, z: 0, facing: 0 }],
    props: satin([
      bench(seed),
      {
        model: AutoMovieArchetypeInfusionStand.create({ id: "stand", height: 1.74 }, seed),
        fixed: true, start: place(-0.53, 0, 0.12),
      },
      {
        model: AutoMovieArchetypeZipperPouch.create({
          id: "pouch", fixed: { height: 0.19, depth: 0.052 }, colors: { cloth: "#a7d8de" },
        }),
        start: { in: station, place: place(0, 0, 0).place },
      },
      {
        model: AutoMovieArchetypeCord.create({
          ...AutoMovieArchetypeCord.REFERENCE.lace, model: "lace", id: "line", length: 0.62,
        }, seed),
      },
    ]),
    statements: [
      stand("attendant"),
      AutoMovieMotionHandling.pickUp({
        id: "raise", from: START, grip: grip("attendant", "right", seam), closes: null,
        support: rest("pouch", station), arrives: 0.63, loads: 0.22, holds: mark("hang/contact", 0.2),
        carry: reach(seam, offset(hook, 0, 0.08, 0), 0.94), stays: 0, stance: FREE,
      }),
      AutoMovieMotionContact.hold({
        id: "hang", from: mark("raise/end"), a: hook, b: seam, arrives: 0.33, lasts: null, stance: FREE,
      }),
      AutoMovieMotionContact.hold({
        id: "connect", from: mark("hang/contact"), a: frame("pouch"), b: frame("line", "firstEnd"),
        arrives: 0.56, lasts: null, stance: FREE,
      }),
      AutoMovieMotionContact.hold({
        id: "inspect", from: mark("connect/contact"),
        ...grip("attendant", "right", frame("line", "secondEnd")),
        arrives: 0.67, lasts: 0.58, stance: FREE,
      }),
      look("attendant", frame("line", "secondEnd"), mark("connect/contact")),
    ],
    end: mark("inspect/end", 0.28),
    events: [
      { id: "raise/lifts", label: "Lift the prop pouch" },
      { id: "hang/contact", label: "Set the seam on the hook" },
      { id: "inspect/contact", label: "Inspect the end of the line" },
    ],
    checks: ["Inspect the hanging pouch and the shift of attention down the prop line."],
  };
}
