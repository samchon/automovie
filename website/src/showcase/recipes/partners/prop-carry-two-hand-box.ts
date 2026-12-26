import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieMotionGrappling, AutoMovieMotionHandling } from "@automovie/motions";

import { grasp } from "../../catalog/grasp";
import { FLOOR, FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { grip, level, offset, rest, walkWith } from "./handling";

export function recipe(seed: number): ISceneRecipe {
  const actor = "porter";
  const radius = AutoMovieArchetypeBox.BUILD.bar.radius;
  const station = offset(FLOOR, 0, 0, 0.43);
  return {
    actors: [{ id: actor, x: 0, z: 0, facing: 0 }],
    props: [{
      model: AutoMovieArchetypeBox.create({
        ...AutoMovieArchetypeBox.REFERENCE, id: "carton", sideHandles: true, load: 5,
      }, seed),
      start: { in: station, place: place(0, 0, 0).place },
    }],
    statements: [
      stand(actor, mark("lift/end")),
      AutoMovieMotionHandling.pickUp({
        id: "lift", from: START, support: rest("carton", station),
        grip: grip(actor, "right", frame("carton", "rightGrip"), radius),
        closes: grasp(actor, "carton"), arrives: 1.3, loads: 0.3, holds: null,
        carry: level("carton", offset(frame(actor), 0, -0.1, 0.36), 1.2),
        stays: null, stance: FREE,
      }),
      AutoMovieMotionGrappling.hold({
        id: "assist", from: START, arrives: mark("lift/contact"), loads: mark("lift/lifts"),
        holds: [{
          grip: grip(actor, "left", frame("carton", "leftGrip"), radius),
          closes: grasp(actor, "carton", "left"),
        }],
        lasts: null, stance: FREE, returns: [],
      }),
      walkWith(actor, ["carton"], mark("lift/end"), 1.05),
    ],
    end: mark("walk/settled", 0.4),
    camera: { eye: { x: -3, y: 1.3, z: 2.5 }, target: { x: 0, y: 0.9, z: 0.65 } },
    events: [
      { id: "lift/contact", label: "Meet the side handles" },
      { id: "lift/lifts", label: "Take the load" },
      { id: "lift/end", label: "Hold the carton close" },
      { id: "walk/land1", label: "First loaded step" },
      { id: "walk/settled", label: "Settle on both feet" },
    ],
    checks: ["Compare the height of the two grips.", "Check both foot plants while the carton travels with the torso."],
  };
}
