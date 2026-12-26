import { AutoMovieArchetypeCarryBasket, AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import { AutoMovieMotionHandling } from "@automovie/motions";

import { grasp } from "../../catalog/grasp";
import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { bench, grip, level, offset, rest, withdraw } from "./handling";
import { satin } from "./satin";

export function recipe(seed: number): ISceneRecipe {
  const station = offset(frame("bench", "top"), -0.28, 0, -0.1);
  const socket = offset(frame("basket", "inside"), -0.06, 0, 0);
  const diameter = 0.065;
  return {
    actors: [{ id: "packer", x: 0, z: 0, facing: 0 }],
    props: satin([
      bench(seed),
      {
        model: AutoMovieArchetypeCarryBasket.create({
          ...AutoMovieArchetypeCarryBasket.REFERENCE, id: "basket", model: "risatorp25",
        }, seed),
        start: { in: frame("bench", "top"), place: place(0.1, 0, -0.04).place }, fixed: true,
      },
      {
        model: AutoMovieArchetypeDrinkware.create({
          id: "bottle", kind: "waterBottle", mass: 0.025, diameter,
        }, seed),
        start: { in: station, place: place(0, 0, 0).place },
      },
    ]),
    statements: [
      stand("packer"),
      AutoMovieMotionHandling.pickUp({
        id: "lift", from: START, support: rest("bottle", station),
        grip: grip("packer", "right", frame("bottle", "body"), diameter / 2),
        arrives: 0.6, loads: 0.25, closes: grasp("packer", "bottle"), holds: mark("insert/leaves"),
        carry: level("bottle", offset(station, 0, 0.33, 0), 0.6), stays: 0, stance: FREE,
      }),
      AutoMovieMotionHandling.putDownAperture({
        id: "insert", from: mark("lift/end"), grip: null, place: rest("bottle", socket),
        through: [level("bottle", offset(socket, 0, 0.33, 0), 0.65)],
        arrives: 0.6, releases: 0.22, opens: null, returns: withdraw("packer", "right"),
        stays: null, stance: FREE,
      }),
    ],
    end: mark("insert/end", 0.25),
    events: [
      { id: "lift/end", label: "Clear the rim" },
      { id: "insert/way/passes/arrival0", label: "Over the opening" },
      { id: "insert/contact", label: "Bottle on the basket floor" },
      { id: "insert/leaves", label: "Release the bottle" },
    ],
    checks: ["Look down the opening at the bottle and handle.", "Watch for contact with either side of the basket."],
  };
}
