import { AutoMovieArchetypeBox, AutoMovieArchetypeWall } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionHandling, AutoMovieMotionKneel } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place } from "../../catalog/stage";
import { grip, level, offset, point, rest, withdraw } from "./handling";

export function recipe(seed: number): ISceneRecipe {
  const stock = point(-0.35, 0, 0.28);
  const course = frame("course", "top");
  return {
    actors: [{ id: "mason", x: 0, z: 0, facing: 0 }],
    props: [
      {
        model: AutoMovieArchetypeWall.create({
          id: "course", kind: "low", length: 1.36, thickness: 0.22, height: 0.35, mass: 175,
        }, seed),
        fixed: true, start: place(0, 0, 0.56),
      },
      {
        model: AutoMovieArchetypeBox.create({
          id: "brick", width: 0.21, depth: 0.1, height: 0.065, mass: 2.1,
        }, seed),
        start: { in: stock, place: place(0, 0, 0).place },
      },
    ],
    statements: [
      AutoMovieMotionKneel.crouch({
        id: "stoop", body: "mason", from: START, low: "deep", braced: false,
        seconds: { lowers: 1, holds: 4.5, rises: null },
      }),
      AutoMovieMotionHandling.pickUp({
        id: "lift", from: mark("stoop/lowest"), support: rest("brick", stock),
        grip: grip("mason", "right", frame("brick", "top")), closes: null,
        arrives: 0.56, loads: 0.2, holds: mark("lay/leaves"),
        carry: level("brick", offset(stock, 0, 0.5, 0), 0.58), stays: 0, stance: FREE,
      }),
      AutoMovieMotionHandling.putDownAperture({
        id: "lay", from: mark("lift/end"), grip: null, place: rest("brick", course),
        through: [level("brick", offset(course, 0, 0.15, 0), 0.52)],
        arrives: 0.42, releases: 0.18, opens: null, returns: withdraw("mason", "right"),
        stays: null, stance: FREE,
      }),
      AutoMovieMotionContact.press({
        id: "tap", from: mark("lay/end"), end: frame("mason", "rightPalm"),
        sites: [{ on: frame("brick", "top"), when: 0.34, lasts: 0.11 }], force: null, clear: 0.07,
      }),
    ],
    end: mark("tap/end", 0.32),
    events: [
      { id: "lift/lifts", label: "Lift the brick" },
      { id: "lay/contact", label: "Seat it on the course" },
      { id: "tap/contact0", label: "Tap the top level" },
    ],
    checks: ["Check the brick clears the edge before it comes down level."],
  };
}
