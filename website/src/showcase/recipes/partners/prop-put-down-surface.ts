import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieMotionGrappling, AutoMovieMotionHandling } from "@automovie/motions";

import { grasp } from "../../catalog/grasp";
import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { bench, grip, offset, rest, withdraw } from "./handling";

export function recipe(seed: number): ISceneRecipe {
  const actor = "packer";
  const station = offset(frame("bench", "top"), 0, 0, -0.1);
  const handle = AutoMovieArchetypeBox.BUILD.bar.radius;
  return {
    actors: [{ id: actor, x: 0, z: 0, facing: 0 }],
    props: [
      bench(seed),
      {
        model: AutoMovieArchetypeBox.create({
          id: "parcel", width: 0.29, depth: 0.28, height: 0.18, sideHandles: true, mass: 0.5,
        }, seed),
        start: { in: offset(frame("bench", "top"), 0, 0, -0.135), place: place(0, 0, 0).place },
      },
    ],
    statements: [
      stand(actor),
      AutoMovieMotionHandling.pickUp({
        id: "raise", from: START,
        support: rest("parcel", offset(frame("bench", "top"), 0, 0, -0.135)),
        grip: grip(actor, "right", frame("parcel", "rightGrip"), handle),
        closes: grasp(actor, "parcel"), arrives: 0.7, loads: 0.25, holds: mark("lower/leaves"),
        carry: {
          end: frame("parcel"), target: offset(station, 0, 0.25, -0.14),
          arrives: 0.6, stance: FREE,
        },
        stays: 0, stance: FREE,
      }),
      AutoMovieMotionGrappling.hold({
        id: "brace", from: START, arrives: mark("raise/contact"), loads: mark("raise/lifts"),
        holds: [{
          grip: grip(actor, "left", frame("parcel", "leftGrip"), handle),
          closes: grasp(actor, "parcel", "left"),
        }],
        lasts: mark("lower/leaves"), stance: FREE, returns: [withdraw(actor, "left")],
      }),
      AutoMovieMotionHandling.putDown({
        id: "lower", from: mark("raise/end", 0.3), grip: null, place: rest("parcel", station),
        arrives: 0.9, releases: 0.3, opens: null, returns: withdraw(actor, "right"),
        stays: null, stance: FREE,
      }),
    ],
    end: mark("lower/end", 0.3),
    events: [
      { id: "raise/end", label: "Box held clear" },
      { id: "lower/contact", label: "Base touches down" },
      { id: "lower/leaves", label: "Hands release both handles" },
      { id: "lower/end", label: "Hands clear" },
    ],
    checks: ["Watch the lower corners for a level landing.", "Check that both hands open before they withdraw."],
  };
}
